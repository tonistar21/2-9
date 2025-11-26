async function createRoom() {
if (!this.newRoomName.trim()) return
try {
const res = await fetch('https://matrix.org/_matrix/client/r0/createRoom', {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Authorization': `Bearer ${this.accessToken}`
},
body: JSON.stringify({
preset: 'private_chat',
name: this.newRoomName.trim(),
invite: this.inviteUser ? [this.inviteUser.trim()] : []
})
})
const data = await res.json()
if (data.room_id) {
this.newRoomId = data.room_id
this.roomId = data.room_id
this.messages = []
this.lastSyncToken = ''
this.inviteUser = ''
this.newRoomName = ''
await this.fetchRoomsWithNames()
await this.fetchMessages()
await this.fetchRoomMembers()
}
} catch (e) {}
}

async function fetchRoomsWithNames() {
if (!this.accessToken) return
try {
const res = await fetch('https://matrix.org/_matrix/client/r0/joined_rooms', {
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const data = await res.json()
if (!data.joined_rooms) {
this.rooms = []
return
}
const roomPromises = data.joined_rooms.map(async id => {
try {
const r = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(id)}/state/m.room.name`, {
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const d = await r.json()
return { roomId: id, name: d?.name || id }
} catch (e) {
return { roomId: id, name: id }
}
})
this.rooms = await Promise.all(roomPromises)
if (this.rooms.length > 0 && !this.roomId) {
this.roomId = this.rooms[0].roomId
await this.fetchMessages()
await this.fetchRoomMembers()
}
} catch (e) {}
}

function getRoomName(roomId) {
return this.rooms.find(r => r.roomId === roomId)?.name || roomId
}

function switchRoom(roomId) {
if (roomId) this.roomId = roomId
this.messages = []
this.lastSyncToken = ''
this.fetchMessages()
this.fetchRoomMembers()
}

async function inviteUserToRoom() {
if (!this.inviteUser.trim() || !this.roomId) return
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(this.roomId)}/invite`, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Authorization': `Bearer ${this.accessToken}`
},
body: JSON.stringify({ user_id: this.inviteUser.trim() })
})
const data = await res.json()
if (!data.errcode) {
this.inviteUser = ''
await this.fetchRoomMembers()
}
} catch (e) {}
}

async function joinRoom() {
if (!this.joinRoomId.trim()) return
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/join/${encodeURIComponent(this.joinRoomId.trim())}`, {
method: 'POST',
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const data = await res.json()
if (data.room_id) {
this.roomId = this.joinRoomId.trim()
this.joinRoomId = ''
this.messages = []
this.lastSyncToken = ''
await this.fetchRoomsWithNames()
await this.fetchMessages()
await this.fetchRoomMembers()
}
} catch (e) {}
}

async function fetchRoomMembers() {
if (!this.accessToken || !this.roomId) {
this.roomMembers = []
return
}
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(this.roomId)}/joined_members`, {
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const data = await res.json()
this.roomMembers = Object.entries(data.joined || {}).map(([userId, info]) => ({
userId,
displayName: info.display_name || userId.split(':')[0].substring(1),
avatarUrl: info.avatar_url
}))
} catch (e) {
this.roomMembers = []
}
}

async function leaveRoom(roomId) {
if (!this.accessToken || !roomId) return
if (!confirm('Ви впевнені, що хочете покинути (видалити) кімнату?')) return
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(roomId)}/leave`, {
method: 'POST',
headers: { 'Authorization': `Bearer ${this.accessToken}` }
})
const data = await res.json()
if (res.ok) {
this.rooms = this.rooms.filter(r => r.roomId !== roomId)
if (this.roomId === roomId) {
this.roomId = ''
this.messages = []
this.roomMembers = []
}
alert('Кімнату покинуто.')
await this.fetchRoomsWithNames()
} else {
alert('Не вдалося покинути кімнату: ' + (data.error || 'Невідома помилка'))
}
} catch (e) {
alert('Помилка: ' + e.message)
}
}

async function kickUser(userId) {
if (!this.accessToken || !this.roomId || !userId) return
if (!confirm(`Викинути користувача ${userId} з кімнати?`)) return
try {
const res = await fetch(`https://matrix.org/_matrix/client/r0/rooms/${encodeURIComponent(this.roomId)}/kick`, {
method: 'POST',
headers: {
'Content-Type': 'application/json',
'Authorization': `Bearer ${this.accessToken}`
},
body: JSON.stringify({ user_id: userId })
})
const data = await res.json()
if (res.ok) {
this.roomMembers = this.roomMembers.filter(m => m.userId !== userId)
alert(`Користувач ${userId} викинутий з кімнати.`)
await this.fetchRoomMembers()
} else {
alert('Не вдалося викинути користувача: ' + (data.error || 'Невідома помилка'))
}
} catch (e) {
alert('Помилка: ' + e.message)
}
}
