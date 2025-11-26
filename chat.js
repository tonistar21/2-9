async function sendMessage() {
if (!this.newMessage.trim() || !this.roomId) return
const msg = this.newMessage.trim()
this.newMessage = ''
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(this.roomId)}/send/m.room.message`, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Authorization': `Bearer ${this.accessToken}`
},
body: JSON.stringify({ msgtype: 'm.text', body: msg })
})
const data = await res.json()
if (data.event_id) {
this.messages.push({ id: data.event_id, body: msg, sender: this.userId })
}
} catch (e) {}
}

async function fetchMessages() {
if (!this.accessToken || !this.roomId) return
try {
const url = this.lastSyncToken
? `https://matrix.org/_matrix/client/r0/sync?since=${this.lastSyncToken}&timeout=30000`
: `https://matrix.org/_matrix/client/r0/sync?timeout=30000`
const res = await fetch(url, {
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const data = await res.json()
if (data.next_batch) {
this.lastSyncToken = data.next_batch
if (data.rooms?.join?.[this.roomId]) {
const rd = data.rooms.join[this.roomId]
rd.timeline?.events?.forEach(ev => {
if (ev.type === 'm.room.message' && !this.messages.find(m => m.id === ev.event_id)) {
this.messages.push({
id: ev.event_id,
body: ev.content.body,
sender: ev.sender
})
}
})
}
if (data.rooms?.invite) {
for (const [room] of Object.entries(data.rooms.invite)) {
await this.joinRoom(room)
}
}
await this.fetchRoomsWithNames()
}
} catch (e) {}
}
