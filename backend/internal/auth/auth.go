// Package auth: băm mật khẩu (PBKDF2-HMAC-SHA256) và JWT.
package auth

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"encoding/base64"
	"errors"
	"fmt"
	"strconv"
	"strings"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const pbkdf2Iter = 210000

func pbkdf2(password, salt []byte, iter, keyLen int) []byte {
	prf := hmac.New(sha256.New, password)
	hLen := prf.Size()
	n := (keyLen + hLen - 1) / hLen
	var dk []byte
	for block := 1; block <= n; block++ {
		prf.Reset()
		prf.Write(salt)
		prf.Write([]byte{byte(block >> 24), byte(block >> 16), byte(block >> 8), byte(block)})
		u := prf.Sum(nil)
		t := make([]byte, len(u))
		copy(t, u)
		for i := 1; i < iter; i++ {
			prf.Reset()
			prf.Write(u)
			u = prf.Sum(u[:0])
			for j := range t {
				t[j] ^= u[j]
			}
		}
		dk = append(dk, t...)
	}
	return dk[:keyLen]
}

func HashPassword(pw string) (string, error) {
	salt := make([]byte, 16)
	if _, err := rand.Read(salt); err != nil {
		return "", err
	}
	h := pbkdf2([]byte(pw), salt, pbkdf2Iter, 32)
	return fmt.Sprintf("pbkdf2$%d$%s$%s", pbkdf2Iter, base64.RawStdEncoding.EncodeToString(salt), base64.RawStdEncoding.EncodeToString(h)), nil
}

func CheckPassword(pw, stored string) bool {
	parts := strings.Split(stored, "$")
	if len(parts) != 4 || parts[0] != "pbkdf2" {
		return false
	}
	iter, err := strconv.Atoi(parts[1])
	if err != nil || iter < 1000 {
		return false
	}
	salt, err1 := base64.RawStdEncoding.DecodeString(parts[2])
	want, err2 := base64.RawStdEncoding.DecodeString(parts[3])
	if err1 != nil || err2 != nil {
		return false
	}
	got := pbkdf2([]byte(pw), salt, iter, len(want))
	return subtle.ConstantTimeCompare(got, want) == 1
}

// UserClaims: JWT đăng nhập của cán bộ, đội, quản trị.
type UserClaims struct {
	UID    int64  `json:"uid"`
	Role   string `json:"role"`
	TeamID int64  `json:"team_id,omitempty"`
	Name   string `json:"name"`
	jwt.RegisteredClaims
}

// MediaClaims: token ngắn hạn cho một sự cố cụ thể (phát hoặc xem luồng).
type MediaClaims struct {
	Inc int64  `json:"inc"`
	Act string `json:"act"` // "publish" | "read"
	jwt.RegisteredClaims
}

type Signer struct{ secret []byte }

func NewSigner(secret string) *Signer { return &Signer{[]byte(secret)} }

func (s *Signer) sign(c jwt.Claims) (string, error) {
	return jwt.NewWithClaims(jwt.SigningMethodHS256, c).SignedString(s.secret)
}

func (s *Signer) NewUserToken(uid int64, role string, teamID int64, name string, ttl time.Duration) (string, error) {
	return s.sign(UserClaims{UID: uid, Role: role, TeamID: teamID, Name: name,
		RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(time.Now().Add(ttl)), IssuedAt: jwt.NewNumericDate(time.Now())}})
}

func (s *Signer) NewMediaToken(inc int64, act string, ttl time.Duration) (string, error) {
	return s.sign(MediaClaims{Inc: inc, Act: act,
		RegisteredClaims: jwt.RegisteredClaims{ExpiresAt: jwt.NewNumericDate(time.Now().Add(ttl)), IssuedAt: jwt.NewNumericDate(time.Now())}})
}

func (s *Signer) ParseUser(tok string) (*UserClaims, error) {
	c := &UserClaims{}
	t, err := jwt.ParseWithClaims(tok, c, s.keyfunc, jwt.WithValidMethods([]string{"HS256"}))
	if err != nil || !t.Valid || c.UID == 0 {
		return nil, errors.New("token không hợp lệ")
	}
	return c, nil
}

func (s *Signer) ParseMedia(tok string) (*MediaClaims, error) {
	c := &MediaClaims{}
	t, err := jwt.ParseWithClaims(tok, c, s.keyfunc, jwt.WithValidMethods([]string{"HS256"}))
	if err != nil || !t.Valid || c.Inc == 0 {
		return nil, errors.New("token không hợp lệ")
	}
	return c, nil
}

func (s *Signer) keyfunc(*jwt.Token) (any, error) { return s.secret, nil }
