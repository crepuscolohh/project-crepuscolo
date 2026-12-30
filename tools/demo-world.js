// The made-up people, servers and messages of the demo.
'use strict';

const TOKEN = 'demo';
const EPOCH = 1420070400000n;
let count = 0n;
const at = when => String(((BigInt(when) - EPOCH) << 22n) + (count++ & 0xfffn));
const now = Date.now();
const MIN = 60e3;
const iso = when => new Date(when).toISOString();

const person = (id, username, global_name, colour, extra = {}) => ({
  id, username, global_name, discriminator: '0', avatar: `${colour}face`, public_flags: 0, flags: 0, bot: false,
  avatar_decoration_data: null, clan: null, primary_guild: null, collectibles: null, display_name_styles: null, banner: null, ...extra,
});
const ME = { ...person('100000000000000001', 'sole', 'Sole', 'cc2f3d'), email: 'sole@example.com', verified: true, phone: null, mfa_enabled: false, premium: false, premium_type: 0, nsfw_allowed: true, purchased_flags: 0, desktop: true, mobile: false, accent_color: null, bio: '', pronouns: '', age_verification_status: 2 };
const PEOPLE = [
  person('100000000000000002', 'luna', 'Luna', '7d5fff'), person('100000000000000003', 'bruno', 'Bruno', '2f9e76'),
  person('100000000000000004', 'giada', 'Giada', 'e08a3c'), person('100000000000000005', 'teo', 'Teo', '3c8fe0'),
  person('100000000000000006', 'marta', 'Marta', 'd1478f'),
];
const [LUNA, BRUNO, GIADA, TEO, MARTA] = PEOPLE;

const ALL = '9007199254740991';
const role = (id, name, color, position, hoist, permissions = '0') => ({ id, name, color, colors: { primary_color: color, secondary_color: null, tertiary_color: null }, position, hoist, permissions, managed: false, mentionable: false, icon: null, unicode_emoji: null, flags: 0 });
const channel = (id, type, name, position, parent_id = null, extra = {}) => ({
  id, type, name, position, parent_id, permission_overwrites: [], flags: 0, ...(type === 0 && { topic: null, nsfw: false, rate_limit_per_user: 0, last_message_id: null }),
  ...(type === 2 && { bitrate: 64000, user_limit: 0, rtc_region: null, last_message_id: null }), ...extra,
});

const guild = (id, name, colour, channels, mine = false) => ({
  id, data_mode: 'full', large: false, lazy: true, member_count: 6, premium_subscription_count: 3, joined_at: iso(now - 90 * 24 * 60 * MIN), version: 1,
  channels, threads: [], roles: [role(id, '@everyone', 0, 0, false, ALL), role(`${id.slice(0, -1)}7`, 'Organizers', 0xff7a6b, 1, true)],
  emojis: [], stickers: [], stage_instances: [], guild_scheduled_events: [], application_command_counts: {}, soundboard_sounds: [],
  properties: {
    id, name, icon: `${colour}icon`, owner_id: mine ? ME.id : LUNA.id, description: null, splash: null, discovery_splash: null, home_header: null, banner: null,
    features: ['SOUNDBOARD'], preferred_locale: 'en-US', afk_channel_id: null, afk_timeout: 300, system_channel_id: null, system_channel_flags: 0, rules_channel_id: null,
    public_updates_channel_id: null, safety_alerts_channel_id: null, verification_level: 0, default_message_notifications: 1, explicit_content_filter: 0, mfa_level: 0,
    max_members: 500000, max_stage_video_channel_users: 50, max_video_channel_users: 25, premium_tier: 1, premium_progress_bar_enabled: false, vanity_url_code: null,
    nsfw: false, nsfw_level: 0, application_id: null, hub_type: null, incidents_data: null, latest_onboarding_question_id: null, clan: null, profile: null, premium_features: null, owner_configured_content_level: 0, moderator_reporting: null,
  },
});

const CROWD = '200000000000000020', DOUGH = '300000000000000012';
const G = '200000000000000010', GENERAL = '300000000000000002', VOICE = '300000000000000006';
const GUILDS = [
  guild(G, 'Lighthouse', 'cc2f3d', [
    channel('300000000000000001', 4, 'Harbour', 0), channel(GENERAL, 0, 'general', 0, '300000000000000001', { topic: 'Whatever washes ashore' }),
    channel('300000000000000003', 0, 'photos', 1, '300000000000000001'), channel('300000000000000004', 0, 'plans', 2, '300000000000000001'),
    channel('300000000000000005', 4, 'Calls', 1), channel(VOICE, 2, 'Lamp room', 0, '300000000000000005'), channel('300000000000000007', 2, 'Quiet', 1, '300000000000000005'),
  ], true),
  // A crowded one: more of everything than fits in a window.
  guild(CROWD, 'Night Bakery', 'e08a3c', [channel(DOUGH, 0, 'dough', 0), ...Array.from({ length: 40 }, (_, i) => channel(`3000000000000001${String(i).padStart(2, '0')}`, 0, `oven-${i + 1}`, i + 1))]),
  guild('200000000000000030', 'Synth Garden', '7d5fff', [channel('300000000000000022', 0, 'patches', 0)]),
];
const DM = '400000000000000001';

const message = (author, content, ago, extra = {}) => ({
  id: at(now - ago * MIN), type: 0, channel_id: GENERAL, author, content, timestamp: iso(now - ago * MIN), edited_timestamp: null, tts: false, mention_everyone: false,
  mentions: [], mention_roles: [], attachments: [], embeds: [], components: [], pinned: false, flags: 0, reactions: [], ...extra,
});
const reaction = (name, n, me = false) => ({ emoji: { id: null, name }, count: n, count_details: { burst: 0, normal: n }, burst_colors: [], me, me_burst: false, burst_me: false, burst_count: 0 });
const MESSAGES = [
  message(LUNA, 'The lamp is back on, come and see it tonight', 95, { reactions: [reaction('🔥', 4, true), reaction('👀', 2)] }),
  message(BRUNO, "I'm bringing the speaker. Anyone for the **late ferry**?", 88),
  message(BRUNO, 'It leaves at 21:40 from pier 3', 87),
  message(GIADA, 'Me! The map is here: https://example.com/pier-3', 61),
  message(TEO, 'Settings that worked for the photos:\n```js\nconst night = { shutter: 1 / 15, iso: 1600 };\n```', 40),
  message(MARTA, `<@${ME.id}> can you open the door for us?`, 12, { mentions: [ME] }),
  message(ME, "Already on my way, I'll be there in ten", 9, { reactions: [reaction('❤️', 3)] }),
  message(LUNA, 'Perfect. See you upstairs', 4),
];

const BAKERS = Array.from({ length: 60 }, (_, i) => person(`1000000000000001${String(i).padStart(2, '0')}`, `baker${i + 1}`, `Baker ${i + 1}`, ['cc2f3d', '7d5fff', '2f9e76', 'e08a3c', '3c8fe0'][i % 5]));
const ORDERS = Array.from({ length: 50 }, (_, i) => message(BAKERS[i % 7], i % 3 ? `Tray ${i + 1} is out of the oven` : `Tray ${i + 1}:\n> 12 rolls\n> 8 loaves\nCount them twice, the morning van leaves early`, 400 - i * 8, { channel_id: DOUGH }));

const member = (user, roles = []) => ({ user, user_id: user.id, roles, nick: null, avatar: null, banner: null, bio: '', joined_at: iso(now - 80 * 24 * 60 * MIN), premium_since: null, pending: false, deaf: false, mute: false, flags: 0, communication_disabled_until: null });
const presence = (user, status, activities = []) => ({ user: { id: user.id }, status, client_status: { desktop: status }, activities, processed_at_timestamp: now });

function start() {
  return [
    ['READY', {
      v: 9, user: ME, session_id: 'demo', session_type: 'normal', auth_session_id_hash: 'ZGVtbw==', static_client_session_id: 'demo', resume_gateway_url: null,
      guilds: GUILDS, users: [ME, ...PEOPLE], merged_members: GUILDS.map(() => [{ ...member(ME), user: undefined }]),
      private_channels: [{ id: DM, type: 1, recipient_ids: [LUNA.id], last_message_id: null, flags: 0, is_spam: false }],
      relationships: PEOPLE.slice(0, 4).map(p => ({ id: p.id, user_id: p.id, type: 1, nickname: null, since: iso(now), is_spam_request: false, stranger_request: false, user_ignored: false })),
      read_state: { version: 1, partial: false, entries: [] }, user_guild_settings: { version: 1, partial: false, entries: [] }, user_settings_proto: '',
      notification_settings: { flags: 0 }, connected_accounts: [], linked_users: [], experiments: [], guild_experiments: [], explicit_content_scan_version: 2, friend_suggestion_count: 0, sessions: [{ session_id: 'demo', status: 'online', activities: [], client_info: { version: 0, os: 'linux', client: 'web' }, active: true }],
      api_code_version: 1, analytics_token: 'demo', country_code: 'IT', geo_ordered_rtc_regions: ['rotterdam'], tutorial: null, consents: { personalization: { consented: false } }, auth: { authenticator_types: [] }, game_relationships: [], broadcaster_user_ids: [], av_sf_protocol_floor: -1, feature_settings: {}, required_action: undefined, _trace: [],
    }],
    ['READY_SUPPLEMENTAL', {
      guilds: GUILDS.map(g => ({ id: g.id, activity_instances: [], embedded_activities: [], voice_states: g.id === G ? [{ user_id: GIADA.id, channel_id: VOICE, session_id: 'g', mute: false, deaf: false, self_mute: false, self_deaf: false, self_video: false, suppress: false, request_to_speak_timestamp: null }] : [] })),
      merged_members: GUILDS.map(() => PEOPLE.map(p => ({ ...member(p), user: undefined }))),
      merged_presences: { friends: [{ ...presence(LUNA, 'online'), user_id: LUNA.id }, { ...presence(BRUNO, 'idle'), user_id: BRUNO.id }], guilds: GUILDS.map(() => []) },
      lazy_private_channels: [], disclose: [], game_invites: [],
    }],
  ];
}

function members() {
  const list = (id, here, away) => ['GUILD_MEMBER_LIST_UPDATE', {
    guild_id: id, id: 'everyone', member_count: here.length + away.length, online_count: here.length, groups: [{ id: 'online', count: here.length }, { id: 'offline', count: away.length }],
    ops: [{ op: 'SYNC', range: [0, 99], items: [{ group: { id: 'online', count: here.length } }, ...here.map(p => ({ member: { ...member(p), presence: presence(p, p === BRUNO ? 'idle' : 'online') } })),
      { group: { id: 'offline', count: away.length } }, ...away.map(p => ({ member: { ...member(p), presence: presence(p, 'offline') } }))] }],
  }];
  return [list(G, [ME, LUNA, BRUNO, GIADA], [TEO, MARTA]), list(CROWD, [ME, ...BAKERS.slice(0, 40)], BAKERS.slice(40))];
}

const voice = ({ guild_id, channel_id, self_mute, self_deaf }) => [['VOICE_STATE_UPDATE', {
  guild_id, channel_id, user_id: ME.id, session_id: 'demo', member: member(ME), mute: false, deaf: false, self_mute: !!self_mute, self_deaf: !!self_deaf, self_video: false, suppress: false, request_to_speak_timestamp: null,
}]];

const SOUND = { sound_id: '500000000000000001', name: 'Foghorn', volume: 1, emoji_id: null, emoji_name: '📯', guild_id: G, available: true, user_id: LUNA.id };
const sounds = () => [['SOUNDBOARD_SOUNDS', { guild_id: G, soundboard_sounds: [SOUND] }]];

let kept = Buffer.alloc(0);

function answer(method, path, sent) {
  let m;
  if (method === 'GET' && (m = /^\/channels\/(\d+)\/messages$/.exec(path))) return [m[1] === GENERAL ? [...MESSAGES].reverse() : m[1] === DOUGH ? [...ORDERS].reverse() : [], 200];
  if (method === 'POST' && (m = /^\/channels\/(\d+)\/messages$/.exec(path))) {
    const said = { ...message(ME, sent.content, 0), id: at(Date.now()), timestamp: iso(Date.now()), channel_id: m[1], nonce: sent.nonce };
    return [said, 200, [['MESSAGE_CREATE', { ...said, guild_id: G, member: member(ME) }]]];
  }
  if (/\/typing$/.test(path)) return [null, 204];
  if (/\/ack$/.test(path)) return [{ token: null }, 200];
  if (path === '/experiments') return [{ fingerprint: 'demo', assignments: [], guild_experiments: [] }, 200];
  if (path === '/gateway') return [{ url: '' }, 200];
  if (/^\/users\/@me\/settings-proto\/\d$/.test(path)) {
    // Two protobuf messages one after the other are the two merged.
    if (sent?.settings) kept = Buffer.concat([kept, Buffer.from(sent.settings, 'base64')]);
    return [{ settings: kept.toString('base64') }, 200];
  }
  if (/^\/soundboard-sounds\/catalog|^\/soundboard-default-sounds/.test(path)) return [path.includes('catalog') ? { default_sounds: [{ ...SOUND, sound_id: '1', name: 'quack', emoji_name: '🦆', guild_id: undefined }], premium_sounds: [] } : [], 200];
  if (/billing|entitlements|quests|promotions|country-code|content-inventory/.test(path)) return [{}, 404];
  if (method === 'GET') return [[], 200];
  return [null, 204];
}

const FACES = Object.fromEntries([ME, ...PEOPLE].map(p => [p.id, p]));
function picture(path) {
  // What people attach: always the same view of a lamp at sea.
  if (/^\/attachments\/.*\.(png|jpe?g|webp)$/.test(path)) return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="400" height="300" fill="#2a1a3a"/><circle cx="290" cy="90" r="42" fill="#ff9a5a"/><rect y="200" width="400" height="100" fill="#0f2a44"/><path d="M90 200l12-110h26l12 110z" fill="#f4e9e2"/></svg>';
  const m = /^\/(avatars|icons)\/(\d+)\/([0-9a-f]{6})(face|icon)/.exec(path);
  if (!m) return null;
  const letter = (m[1] === 'avatars' ? FACES[m[2]]?.global_name : GUILDS.find(g => g.id === m[2])?.properties.name)?.[0] ?? '?';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#${m[3]}"/><text x="64" y="86" font-family="sans-serif" font-size="62" font-weight="700" text-anchor="middle" fill="#fff">${letter}</text></svg>`;
}

/** Half a second of a 440 Hz tone. */
function beep() {
  const rate = 48000, n = rate / 2, wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round(Math.sin(i * 440 * 2 * Math.PI / rate) * 12000), 44 + i * 2);
  return wav;
}

module.exports = { TOKEN, start, voice, members, sounds, answer, picture, beep };
