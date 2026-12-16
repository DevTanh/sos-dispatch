import re, sys, time, json
from playwright.sync_api import sync_playwright, expect

BASE = 'http://localhost:4173'
TEAM_USER = {'Đội cứu hộ số 1': 'doi1', 'Đội cứu hộ số 2': 'doi2', 'Đội y tế số 1': 'doi3'}
res = []
def ok(name, cond=True, extra=''):
    res.append((name, bool(cond)))
    print(('PASS ' if cond else 'FAIL ') + name + (' — ' + str(extra) if extra else ''), flush=True)

def login(page, user, pw):
    page.goto(BASE + '/login')
    page.fill('input[name=username]', user); page.fill('input[name=password]', pw)
    page.click('button:has-text("Đăng nhập")')

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
                                 '--disable-features=WebRtcHideLocalIpsWithMdns', '--autoplay-policy=no-user-gesture-required'])
    # --- trực ban
    ops_ctx = b.new_context(viewport={'width': 1280, 'height': 800})
    ops = ops_ctx.new_page(); login(ops, 'truc1', 'truc123')
    expect(ops.locator('text=Bản đồ điều hành').first).to_be_visible(timeout=10000)
    ok('Trực ban đăng nhập, vào Web điều hành')
    menu = ops.locator('aside nav a').all_inner_texts()
    ok('Menu trực ban KHÔNG có mục quản trị', not any('tài khoản' in m.lower() or 'danh mục' in m.lower() for m in menu), menu)

    # --- người báo tin (ẩn danh)
    rep_ctx = b.new_context(viewport={'width': 390, 'height': 800}, geolocation={'latitude': 21.0285, 'longitude': 105.8542, 'accuracy': 15},
                            permissions=['geolocation', 'camera', 'microphone'])
    rep = rep_ctx.new_page(); rep.goto(BASE + '/')
    expect(rep.locator('text=Nguyên mẫu nghiên cứu')).to_be_visible()
    ok('Trang báo tin hiển thị cảnh báo "nguyên mẫu, không thay thế 113/114/115"')
    expect(rep.locator('text=±15 m')).to_be_visible(timeout=8000)
    ok('Lấy được vị trí GPS kèm sai số')
    rep.fill('input[placeholder^="Họ tên"]', 'Nguyễn Văn An')
    rep.screenshot(path='shot_reporter_1.png')
    t0 = time.time()
    rep.click('[data-testid=sos-button]')
    expect(rep.locator('[data-testid=incident-code]')).to_be_visible(timeout=10000)
    code = rep.locator('[data-testid=incident-code]').inner_text()
    ok('Bấm SOS không cần đăng nhập -> có mã sự cố', code.startswith('SOS-'), code)

    # cảnh báo thời gian thực trên Web điều hành
    expect(ops.locator('[data-testid=sos-alert]')).to_be_visible(timeout=10000)
    ok('Web điều hành nhận cảnh báo SOS qua WebSocket', True, f'{time.time()-t0:.2f}s từ lúc bấm')
    expect(rep.locator('[data-testid=live-badge]')).to_be_visible(timeout=20000)
    ok('Người báo tin phát video lên MediaMTX (WHIP)')

    # trực ban mở sự cố, xem video (WHEP)
    ops.locator('[data-testid=incident-row]').first.click()
    expect(ops.locator('[data-testid=detail-panel]')).to_be_visible()
    vid = ops.locator('[data-testid=whep-video]')
    deadline = time.time() + 25; w = 0
    while time.time() < deadline:
        w = vid.evaluate('v => v.videoWidth')
        if w > 0: break
        time.sleep(0.5)
    ok('Trực ban xem được video trực tiếp (WHEP) có hình', w > 0, f'{w}px')
    t1 = vid.evaluate('v => v.currentTime'); time.sleep(1.5); t2 = vid.evaluate('v => v.currentTime')
    ok('Video đang chạy (currentTime tăng)', t2 > t1, f'{t1:.2f} -> {t2:.2f}')
    ops.screenshot(path='shot_ops_1.png')

    # xác minh
    ops.select_option('[data-testid=sel-type]', label='Tai nạn giao thông')
    ops.click('[data-testid=btn-verify]')
    expect(ops.locator('[data-testid=detail-panel] >> text=Đã xác minh').first).to_be_visible(timeout=8000)
    ok('Xác minh và phân loại sự cố')
    expect(rep.locator('[data-testid=track-status]')).to_have_text('Đã xác minh', timeout=8000)
    ok('Người báo tin thấy trạng thái cập nhật "Đã xác minh"')

    # đội gần nhất
    expect(ops.locator('[data-testid=team-check]').first).to_be_visible(timeout=15000)
    n = ops.locator('[data-testid=team-check]').count()
    ok('Gợi ý đội sẵn sàng gần nhất (PostGIS)', n >= 1, f'{n} đội')
    first_label = ops.locator('[data-testid=team-check]').first.locator('xpath=..').inner_text()
    team_name = next((k for k in TEAM_USER if k in first_label), first_label)
    ops.locator('[data-testid=team-check]').first.check()
    ops.click('[data-testid=btn-dispatch]')
    expect(ops.locator('[data-testid=detail-panel] >> text=Đã điều động').first).to_be_visible(timeout=8000)
    ok('Điều động đội xử lý', True, team_name)

    # đội hiện trường
    user = next((u for k, u in TEAM_USER.items() if k in team_name), None)
    ok('Xác định tài khoản đội được điều động', user is not None, f'{team_name} -> {user}')
    team_ctx = b.new_context(viewport={'width': 390, 'height': 800}, geolocation={'latitude': 21.03, 'longitude': 105.85}, permissions=['geolocation'])
    team = team_ctx.new_page(); login(team, user, 'doi123')
    card = team.locator('[data-testid=assignment-card]').first
    expect(card).to_be_visible(timeout=10000)
    ok('Đội thấy nhiệm vụ được giao')
    card.click()
    team.screenshot(path='shot_team_1.png')
    team.click('[data-testid=btn-accept]')
    for i, lab in enumerate(['en_route', 'arrived', 'working']):
        team.click('[data-testid=btn-next]'); time.sleep(0.6)
    ok('Đội cập nhật: nhận → di chuyển → đến nơi → xử lý')
    expect(ops.locator('[data-testid=detail-panel] >> text=Đang xử lý').first).to_be_visible(timeout=8000)
    ok('Sự cố tự chuyển "Đang xử lý" khi đội đến nơi (Web điều hành cập nhật thời gian thực)')
    team.fill('textarea', 'Đã sơ cứu và bàn giao nạn nhân')
    team.click('[data-testid=btn-next]')
    expect(ops.locator('[data-testid=btn-close]')).to_be_visible(timeout=8000)
    ok('Đội báo hoàn thành -> trực ban được phép đóng sự cố')
    ops.fill('input[placeholder="Ghi chú đóng sự cố"]', 'Hoàn tất')
    ops.click('[data-testid=btn-close]')
    expect(rep.locator('[data-testid=track-status]')).to_have_text('Đã đóng', timeout=8000)
    ok('Đóng sự cố; người báo tin thấy "Đã đóng"')
    ops.goto(BASE + '/ops/logs')
    expect(ops.locator('table >> text=Hoàn tất').first).to_be_visible(timeout=8000)
    rows = ops.locator('tbody tr').count()
    ok('Nhật ký điều phối ghi đủ các bước', rows >= 8, f'{rows} dòng')
    ops.screenshot(path='shot_logs.png')

    # phân quyền menu: admin
    adm_ctx = b.new_context(viewport={'width': 1280, 'height': 800}); adm = adm_ctx.new_page(); login(adm, 'admin', 'admin123')
    expect(adm.locator('aside nav a:has-text("Quản lý tài khoản")')).to_be_visible(timeout=10000)
    ok('Menu quản trị viên có đủ mục (tài khoản, danh mục)')
    # trực ban gõ thẳng URL trang quản trị -> bị chuyển hướng
    ops.goto(BASE + '/ops/users'); time.sleep(1.5)
    path = ops.evaluate('location.pathname'); ok('Trực ban gõ thẳng /ops/users bị chuyển hướng về /ops', path == '/ops', path)
    # spam: 3 lần tối đa/10 phút theo thiết bị (đã dùng 1)
    codes = []
    for i in range(3):
        r = rep.request.post(BASE + '/api/v1/incidents', data=json.dumps({'lat': 21.2 + i * 0.01, 'lng': 105.9}), headers={'Content-Type': 'application/json', 'X-Device-Id': 'x'})
        codes.append(r.status)
    r2 = rep.request.post(BASE + '/api/v1/incidents', data=json.dumps({'lat': 21.0, 'lng': 105.0}), headers={'Content-Type': 'application/json', 'X-Device-Id': 'x'})
    ok('Giới hạn tần suất: gửi quá nhiều bị từ chối (429)', r2.status == 429 or 429 in codes, f'{codes} rồi {r2.status}')

    # --- API quản trị: tạo tài khoản, đội, loại sự cố; trực ban không được dùng
    import urllib.request
    def call(method, path, body=None, token=None):
        req = urllib.request.Request(BASE + '/api/v1' + path, method=method, data=json.dumps(body).encode() if body is not None else None,
                                     headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + token} if token else {})})
        try:
            with urllib.request.urlopen(req) as r: return r.status, r.read().decode()
        except urllib.error.HTTPError as e: return e.code, e.read().decode()
    _, tb = call('POST', '/auth/login', {'username': 'admin', 'password': 'admin123'}); at = json.loads(tb)['token']
    _, tb = call('POST', '/auth/login', {'username': 'truc1', 'password': 'truc123'}); dt = json.loads(tb)['token']
    st, tb = call('POST', '/teams', {'code': 'T99', 'name': 'Đội thử nghiệm', 'kind': 'fire'}, at); tid = json.loads(tb).get('id')
    ok('Admin tạo đội xử lý mới', st == 201, st)
    st, _ = call('POST', '/users', {'username': 'doi99', 'password': 'matkhau99', 'fullName': 'Đội thử nghiệm', 'role': 'team', 'teamId': tid}, at)
    ok('Admin tạo tài khoản cho đội', st == 201, st)
    st, _ = call('POST', '/users', {'username': 'xx', 'password': 'short', 'fullName': 'x', 'role': 'admin'}, at)
    ok('Từ chối tài khoản không hợp lệ (mật khẩu ngắn)', st == 400, st)
    st, _ = call('POST', '/incident-types', {'code': 'ngap', 'name': 'Ngập lụt', 'priority': 2}, at)
    ok('Admin tạo loại sự cố mới', st == 201, st)
    st, _ = call('POST', '/users', {'username': 'hack1', 'password': 'matkhau99', 'fullName': 'x', 'role': 'admin'}, dt)
    ok('Trực ban KHÔNG được tạo tài khoản (403)', st == 403, st)
    st, _ = call('GET', '/incidents', None, None)
    ok('Gọi API điều hành không có token bị từ chối (401)', st == 401, st)
    st, tb = call('POST', '/auth/login', {'username': 'doi99', 'password': 'matkhau99'})
    ok('Tài khoản đội mới đăng nhập được', st == 200, st)
    adm.screenshot(path='shot_admin.png')
    b.close()

fails = [n for n, c in res if not c]
print(f'\nKẾT QUẢ: {len(res)-len(fails)}/{len(res)} đạt')
sys.exit(1 if fails else 0)
