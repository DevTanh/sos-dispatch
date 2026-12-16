import { getConfig } from './api'

function waitIce(pc: RTCPeerConnection, ms = 2500): Promise<void> {
  return new Promise((resolve) => {
    if (pc.iceGatheringState === 'complete') return resolve()
    const t = setTimeout(resolve, ms)
    pc.addEventListener('icegatheringstatechange', () => {
      if (pc.iceGatheringState === 'complete') { clearTimeout(t); resolve() }
    })
  })
}

async function mediaUrl(path: string, kind: 'whip' | 'whep') {
  const cfg = await getConfig()
  return `${location.origin}${cfg.mediaBase}/${path}/${kind}`
}

export interface Publisher { pc: RTCPeerConnection; stop: () => Promise<void> }

/** Phát luồng camera/micro lên MediaMTX theo giao thức WHIP (RFC 9725). */
export async function whipPublish(path: string, token: string, stream: MediaStream): Promise<Publisher> {
  const cfg = await getConfig()
  const url = await mediaUrl(path, 'whip')
  const pc = new RTCPeerConnection({ iceServers: cfg.iceServers })
  stream.getTracks().forEach((t) => pc.addTransceiver(t, { direction: 'sendonly', streams: [stream] }))
  await pc.setLocalDescription(await pc.createOffer())
  await waitIce(pc)
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/sdp', Authorization: 'Bearer ' + token },
    body: pc.localDescription!.sdp,
  })
  if (!res.ok) { pc.close(); throw new Error(`WHIP ${res.status}`) }
  const loc = res.headers.get('Location')
  const sessionId = loc ? loc.split('/').filter(Boolean).pop() : null
  await pc.setRemoteDescription({ type: 'answer', sdp: await res.text() })
  return {
    pc,
    stop: async () => {
      try {
        if (sessionId) await fetch(`${url}/${sessionId}`, { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } })
      } catch { /* bỏ qua */ }
      pc.close()
    },
  }
}

export interface Viewer { pc: RTCPeerConnection; stop: () => void }

/** Xem luồng của một sự cố theo giao thức WHEP. */
export async function whepPlay(path: string, token: string, onStream: (s: MediaStream) => void, onState?: (s: RTCPeerConnectionState) => void): Promise<Viewer> {
  const cfg = await getConfig()
  const url = await mediaUrl(path, 'whep')
  const pc = new RTCPeerConnection({ iceServers: cfg.iceServers })
  pc.addTransceiver('video', { direction: 'recvonly' })
  pc.addTransceiver('audio', { direction: 'recvonly' })
  pc.ontrack = (e) => onStream(e.streams[0])
  pc.onconnectionstatechange = () => onState?.(pc.connectionState)
  await pc.setLocalDescription(await pc.createOffer())
  await waitIce(pc)
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/sdp', Authorization: 'Bearer ' + token },
    body: pc.localDescription!.sdp,
  })
  if (!res.ok) { pc.close(); throw new Error(`WHEP ${res.status}`) }
  await pc.setRemoteDescription({ type: 'answer', sdp: await res.text() })
  return { pc, stop: () => pc.close() }
}
