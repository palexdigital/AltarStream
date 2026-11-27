/* ============================================================
   AltarStream — app.js
   Router, state, demo data, public pages, dashboard pages
   ============================================================ */

'use strict';

/* ── SECTION 1: STATE & STORAGE HELPERS ──────────────────── */
const AppState = {
  theme: 'dark',
  route: 'home',
  routeParam: null,
  dashSection: 'overview',
  dashAuthed: false,
  followed: [],
  reminders: [],
  schedules: [],
  recordings: [],
  broadcastDest: '',
  currentMacros: []
};

function safeGet(key, def) {
  try { const v = localStorage.getItem(key); return v !== null ? JSON.parse(v) : def; }
  catch { return def; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function safeRemove(key) { try { localStorage.removeItem(key); } catch {} }

function loadState() {
  AppState.theme       = safeGet('as_theme', matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  AppState.dashAuthed  = safeGet('as_authed', false);
  AppState.followed    = safeGet('as_followed', []);
  AppState.reminders   = safeGet('as_reminders', []);
  AppState.schedules   = safeGet('as_schedules', defaultSchedules());
  AppState.recordings  = safeGet('as_recordings', []);
  AppState.broadcastDest = safeGet('as_broadcast_dest', '');
  AppState.currentMacros = safeGet('as_macros', defaultMacros());
}

function saveState() {
  safeSet('as_theme', AppState.theme);
  safeSet('as_authed', AppState.dashAuthed);
  safeSet('as_followed', AppState.followed);
  safeSet('as_reminders', AppState.reminders);
  safeSet('as_schedules', AppState.schedules);
  safeSet('as_recordings', AppState.recordings);
  safeSet('as_broadcast_dest', AppState.broadcastDest);
  safeSet('as_macros', AppState.currentMacros);
}

/* ── SECTION 2: DEMO DATA ─────────────────────────────────── */
const DEMO_CHURCHES = [
  { slug:'grace-community', name:'Grace Community Church', city:'Lagos', country:'Nigeria', flag:'🇳🇬', desc:'A vibrant, multigenerational church committed to worship, the Word, and reaching West Africa with the Gospel.', followers:12400, denomination:'Non-denominational', live:true, viewers:847, color:'#1a4a7a', accent:'#4aa8e8', abbr:'GCC' },
  { slug:'cornerstone-global', name:'Cornerstone Global Ministries', city:'London', country:'UK', flag:'🇬🇧', desc:'An international congregation in the heart of London, broadcasting across Europe, Africa and beyond.', followers:8900, denomination:'Pentecostal', live:false, viewers:0, color:'#4a1a7a', accent:'#9a5ae8', abbr:'CGM' },
  { slug:'mountain-of-fire', name:'Mountain of Fire Chapel', city:'Nairobi', country:'Kenya', flag:'🇰🇪', desc:'Powerful prayer and prophetic ministry reaching East Africa and the global diaspora.', followers:21000, denomination:'Charismatic', live:true, viewers:2140, color:'#7a1a1a', accent:'#e84a4a', abbr:'MFC' },
  { slug:'blessed-hope', name:'Blessed Hope Reformed Church', city:'Johannesburg', country:'South Africa', flag:'🇿🇦', desc:'Reformed theology, expository preaching, and passionate worship in Southern Africa.', followers:5600, denomination:'Reformed', live:false, viewers:0, color:'#1a5a2a', accent:'#4ae84a', abbr:'BHR' },
  { slug:'river-of-life', name:'River of Life Fellowship', city:'Houston', country:'USA', flag:'🇺🇸', desc:'A family-centered church with deep roots in biblical discipleship and community outreach.', followers:34000, denomination:'Baptist', live:true, viewers:4300, color:'#1a3a7a', accent:'#5a9af0', abbr:'RLF' },
  { slug:'harvest-tabernacle', name:'Harvest Tabernacle International', city:'Accra', country:'Ghana', flag:'🇬🇭', desc:'A tabernacle of praise, prayer and prophetic declaration serving the Greater Accra region.', followers:9800, denomination:'Pentecostal', live:false, viewers:0, color:'#5a3a0a', accent:'#e8a040', abbr:'HTI' },
  { slug:'new-covenant', name:'New Covenant Worship Centre', city:'Toronto', country:'Canada', flag:'🇨🇦', desc:'Multicultural, multilingual worship bringing together the nations in one house of prayer.', followers:7200, denomination:'Charismatic', live:false, viewers:0, color:'#2a1a5a', accent:'#8a6ae0', abbr:'NCW' },
  { slug:'calvary-chapel', name:'Calvary Chapel São Paulo', city:'São Paulo', country:'Brazil', flag:'🇧🇷', desc:'Calvary-affiliated congregation serving the Brazilian community with solid Bible teaching.', followers:15600, denomination:'Calvary Chapel', live:true, viewers:1920, color:'#5a1a3a', accent:'#e06090', abbr:'CCS' },
  { slug:'life-springs', name:'Life Springs Church', city:'Sydney', country:'Australia', flag:'🇦🇺', desc:'Contemporary, culturally engaged congregation in New South Wales committed to apostolic vision.', followers:11200, denomination:'Apostolic', live:false, viewers:0, color:'#1a4a5a', accent:'#40c0c8', abbr:'LSC' },
  { slug:'kings-embassy', name:"King's Embassy Ministry", city:'Manila', country:'Philippines', flag:'🇵🇭', desc:'A royal priesthood of believers proclaiming the Kingdom of God across Southeast Asia.', followers:28000, denomination:'Word of Faith', live:true, viewers:3600, color:'#3a4a1a', accent:'#90c840', abbr:'KEM' },
  { slug:'beacon-light', name:'Beacon Light Cathedral', city:'Berlin', country:'Germany', flag:'🇩🇪', desc:'European mission hub with services in German, English and French for a diverse congregation.', followers:4300, denomination:'Non-denominational', live:false, viewers:0, color:'#1a4a4a', accent:'#40c8b0', abbr:'BLC' },
  { slug:'glory-church', name:'Glory Church International', city:'Dubai', country:'UAE', flag:'🇦🇪', desc:'Serving the multinational Christian community in the Gulf with faith, fellowship and outreach.', followers:6700, denomination:'Interdenominational', live:true, viewers:1180, color:'#4a3a1a', accent:'#e0b040', abbr:'GCI' }
];

const DEMO_SERMONS = [
  { id:'s001', churchSlug:'grace-community', churchName:'Grace Community Church', title:'Walking in Covenant Faithfulness', speaker:'Pastor Emmanuel Ike', date:'Nov 24, 2026', duration:'52:14', views:3842, category:'sermons', thumbnail:'#1a4a7a' },
  { id:'s002', churchSlug:'river-of-life', churchName:'River of Life Fellowship', title:'The Fruit of the Spirit in a Distracted World', speaker:'Dr Sarah Mitchell', date:'Nov 23, 2026', duration:'38:50', views:9201, category:'sermons', thumbnail:'#1a3a7a' },
  { id:'s003', churchSlug:'mountain-of-fire', churchName:'Mountain of Fire Chapel', title:'30 Days of Targeted Prayer', speaker:'Apostle David Odhiambo', date:'Nov 22, 2026', duration:'1:04:30', views:14500, category:'prayer', thumbnail:'#7a1a1a' },
  { id:'s004', churchSlug:'cornerstone-global', churchName:'Cornerstone Global', title:'Wisdom in the Age of Information', speaker:'Rev. Claire Thompson', date:'Nov 20, 2026', duration:'44:00', views:2100, category:'sermons', thumbnail:'#4a1a7a' },
  { id:'s005', churchSlug:'harvest-tabernacle', churchName:'Harvest Tabernacle', title:'Praise That Breaks Yokes', speaker:'Bishop Samuel Asante', date:'Nov 17, 2026', duration:'1:12:00', views:6300, category:'worship', thumbnail:'#5a3a0a' },
  { id:'s006', churchSlug:'kings-embassy', churchName:"King's Embassy", title:'Kingdom Economics', speaker:'Pastor Grace Reyes', date:'Nov 16, 2026', duration:'56:22', views:11400, category:'sermons', thumbnail:'#3a4a1a' },
  { id:'s007', churchSlug:'blessed-hope', churchName:'Blessed Hope Reformed', title:'Heidelberg Catechism: Lord\'s Day 1', speaker:'Dr Johan van Rooyen', date:'Nov 10, 2026', duration:'40:15', views:1800, category:'bible-study', thumbnail:'#1a5a2a' },
  { id:'s008', churchSlug:'new-covenant', churchName:'New Covenant Worship', title:'Youth Rising: Called and Equipped', speaker:'Pastor Maria Chen', date:'Nov 9, 2026', duration:'32:45', views:3400, category:'youth', thumbnail:'#2a1a5a' }
];

const DEMO_EVENTS = [
  { id:'e001', churchSlug:'grace-community', churchName:'Grace Community Church', title:'Annual Thanksgiving Worship Night', date:'2026-12-01', time:'18:00', timezone:'WAT', type:'worship', desc:'A night of praise, thanksgiving and corporate worship. All are welcome.', virtual:true, inPerson:true },
  { id:'e002', churchSlug:'river-of-life', churchName:'River of Life Fellowship', title:'Bible Study: Book of Romans Series', date:'2026-12-03', time:'19:00', timezone:'CST', type:'bible-study', desc:'Weekly deep-dive into Paul\'s letter to the Romans. Zoom link will be shared.', virtual:true, inPerson:false },
  { id:'e003', churchSlug:'mountain-of-fire', churchName:'Mountain of Fire Chapel', title:'72-Hour Prayer Summit', date:'2026-12-05', time:'06:00', timezone:'EAT', type:'prayer', desc:'Three days of unceasing prayer for nations, families and breakthrough.', virtual:true, inPerson:true },
  { id:'e004', churchSlug:'cornerstone-global', churchName:'Cornerstone Global', title:'Youth Conference: Next Gen Faith', date:'2026-12-07', time:'10:00', timezone:'GMT', type:'youth', desc:'A weekend for young people to encounter God and discover their calling.', virtual:false, inPerson:true },
  { id:'e005', churchSlug:'kings-embassy', churchName:"King's Embassy", title:'Healing and Miracle Service', date:'2026-12-10', time:'09:00', timezone:'PHT', type:'conference', desc:'Special service with teaching on divine healing. Bring someone who needs a miracle.', virtual:true, inPerson:true },
  { id:'e006', churchSlug:'harvest-tabernacle', churchName:'Harvest Tabernacle', title:'Christmas Carol Night', date:'2026-12-14', time:'17:00', timezone:'GMT', type:'worship', desc:'Traditional and contemporary carols celebrating the birth of our Saviour.', virtual:true, inPerson:true },
  { id:'e007', churchSlug:'calvary-chapel', churchName:'Calvary Chapel São Paulo', title:'Marriage Enrichment Seminar', date:'2026-12-15', time:'09:00', timezone:'BRT', type:'conference', desc:'Strengthening marriages through biblical principles. Couples welcome.', virtual:false, inPerson:true },
  { id:'e008', churchSlug:'life-springs', churchName:'Life Springs Church', title:'New Year\'s Eve Crossover Service', date:'2026-12-31', time:'22:00', timezone:'AEDT', type:'worship', desc:'Cross into the New Year with prayer, worship and declaration. Stream goes global.', virtual:true, inPerson:true }
];

const DEMO_CHAT = [
  { name:'Sister Amara', text:'Praise God! This service is so anointed!', time:'10:02' },
  { name:'Brother Kofi', text:'Watching from Kumasi 🙏', time:'10:03' },
  { name:'Maria L.', text:'The worship is incredible today', time:'10:04' },
  { name:'James K.', text:'Can feel the presence of the Lord', time:'10:05' },
  { name:'Deacon Peter', text:'📌 Prayer request: Please pray for healing for my mother Rose.', time:'10:06', pinned:true },
  { name:'Grace N.', text:'This word is exactly what I needed this morning', time:'10:08' },
  { name:'Emmanuel T.', text:'Joining from Lagos, Nigeria 🇳🇬', time:'10:09' },
  { name:'Rejoice A.', text:'God is faithful! Hallelujah', time:'10:11' },
  { name:'Michael B.', text:'Watching with my whole family in Manchester', time:'10:12' },
  { name:'Hope O.', text:'Can we get the notes from today\'s message?', time:'10:14' }
];

const DEMO_POLL = {
  question: 'Which topic would you like next Sunday?',
  options: [
    { text: 'Faith and Finances', votes: 142 },
    { text: 'Marriage and Family', votes: 98 },
    { text: 'The Holy Spirit', votes: 203 },
    { text: 'End-Times Prophecy', votes: 77 }
  ]
};

const DEMO_CAPTIONS = [
  "Welcome, everyone, to our Sunday morning service.",
  "We are so glad you could join us today, whether in person or online.",
  "Let us begin with a word of prayer.",
  "Heavenly Father, we come before You with grateful hearts.",
  "Thank You for Your faithfulness, Your mercy and Your grace.",
  "Open our hearts to receive Your word today.",
  "In Jesus' name, Amen."
];

const BIBLE_VERSES = [
  { ref:'John 3:16', text:'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.' },
  { ref:'Psalm 23:1', text:'The LORD is my shepherd; I shall not want.' },
  { ref:'Romans 8:28', text:'And we know that all things work together for good to them that love God, to them who are the called according to his purpose.' },
  { ref:'Philippians 4:13', text:'I can do all things through Christ which strengtheneth me.' },
  { ref:'Jeremiah 29:11', text:'For I know the thoughts that I think toward you, saith the LORD, thoughts of peace, and not of evil, to give you an expected end.' },
  { ref:'Proverbs 3:5', text:'Trust in the LORD with all thine heart; and lean not unto thine own understanding.' },
  { ref:'Isaiah 40:31', text:'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.' },
  { ref:'Matthew 6:33', text:'But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.' },
  { ref:'Romans 10:9', text:'That if thou shalt confess with thy mouth the Lord Jesus, and shalt believe in thine heart that God hath raised him from the dead, thou shalt be saved.' },
  { ref:'2 Corinthians 5:17', text:'Therefore if any man be in Christ, he is a new creature: old things are passed away; behold, all things are become new.' },
  { ref:'Hebrews 11:1', text:'Now faith is the substance of things hoped for, the evidence of things not seen.' },
  { ref:'James 1:5', text:'If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.' },
  { ref:'1 Corinthians 13:4', text:'Charity suffereth long, and is kind; charity envieth not; charity vaunteth not itself, is not puffed up.' },
  { ref:'Matthew 28:19', text:'Go ye therefore, and teach all nations, baptizing them in the name of the Father, and of the Son, and of the Holy Ghost.' },
  { ref:'John 14:6', text:'Jesus saith unto him, I am the way, the truth, and the life: no man cometh unto the Father, but by me.' },
  { ref:'Ephesians 2:8', text:'For by grace are ye saved through faith; and that not of yourselves: it is the gift of God.' },
  { ref:'Psalm 46:1', text:'God is our refuge and strength, a very present help in trouble.' },
  { ref:'Romans 12:2', text:'And be not conformed to this world: but be ye transformed by the renewing of your mind.' },
  { ref:'Galatians 5:22', text:'But the fruit of the Spirit is love, joy, peace, longsuffering, gentleness, goodness, faith.' },
  { ref:'Revelation 3:20', text:'Behold, I stand at the door, and knock: if any man hear my voice, and open the door, I will come in to him, and will sup with him, and he with me.' },
  { ref:'Matthew 11:28', text:'Come unto me, all ye that labour and are heavy laden, and I will give you rest.' },
  { ref:'John 15:5', text:'I am the vine, ye are the branches: He that abideth in me, and I in him, the same bringeth forth much fruit: for without me ye can do nothing.' },
  { ref:'Psalm 119:105', text:'Thy word is a lamp unto my feet, and a light unto my path.' },
  { ref:'Isaiah 53:5', text:'But he was wounded for our transgressions, he was bruised for our iniquities: the chastisement of our peace was upon him; and with his stripes we are healed.' },
  { ref:'Proverbs 22:6', text:'Train up a child in the way he should go: and when he is old, he will not depart from it.' },
  { ref:'1 Peter 5:7', text:'Casting all your care upon him; for he careth for you.' },
  { ref:'Joshua 1:9', text:'Have not I commanded thee? Be strong and of a good courage; be not afraid, neither be thou dismayed: for the LORD thy God is with thee whithersoever thou goest.' },
  { ref:'Psalm 27:1', text:'The LORD is my light and my salvation; whom shall I fear? the LORD is the strength of my life; of whom shall I be afraid?' },
  { ref:'2 Timothy 3:16', text:'All scripture is given by inspiration of God, and is profitable for doctrine, for reproof, for correction, for instruction in righteousness.' },
  { ref:'Lamentations 3:22', text:'It is of the LORD\'s mercies that we are not consumed, because his compassions fail not.' },
  { ref:'Psalm 150:6', text:'Let every thing that hath breath praise the LORD. Praise ye the LORD.' },
  { ref:'John 10:10', text:'The thief cometh not, but for to steal, and to kill, and to destroy: I am come that they might have life, and that they might have it more abundantly.' },
  { ref:'Genesis 1:1', text:'In the beginning God created the heaven and the earth.' },
  { ref:'Deuteronomy 31:6', text:'Be strong and of a good courage, fear not, nor be afraid of them: for the LORD thy God, he it is that doth go with thee; he will not fail thee, nor forsake thee.' },
  { ref:'Matthew 5:14', text:'Ye are the light of the world. A city that is set on an hill cannot be hid.' },
  { ref:'1 John 4:8', text:'He that loveth not knoweth not God; for God is love.' },
  { ref:'Romans 6:23', text:'For the wages of sin is death; but the gift of God is eternal life through Jesus Christ our Lord.' },
  { ref:'Psalm 34:8', text:'O taste and see that the LORD is good: blessed is the man that trusteth in him.' },
  { ref:'Matthew 22:37', text:'Jesus said unto him, Thou shalt love the Lord thy God with all thy heart, and with all thy soul, and with all thy mind.' },
  { ref:'Revelation 21:4', text:'And God shall wipe away all tears from their eyes; and there shall be no more death, neither sorrow, nor crying, neither shall there be any more pain: for the former things are passed away.' },
  { ref:'Luke 6:31', text:'And as ye would that men should do to you, do ye also to them likewise.' },
  { ref:'Micah 6:8', text:'He hath shewed thee, O man, what is good; and what doth the LORD require of thee, but to do justly, and to love mercy, and to walk humbly with thy God?' }
];

const SAMPLE_LYRICS = {
  title: 'Amazing Grace',
  author: 'John Newton (Public Domain)',
  slides: [
    ['Amazing grace! How sweet the sound', 'That saved a wretch like me!', 'I once was lost, but now am found;', 'Was blind, but now I see.'],
    ["'Twas grace that taught my heart to fear,", 'And grace my fears relieved;', 'How precious did that grace appear', 'The hour I first believed.'],
    ['Through many dangers, toils, and snares,', 'I have already come;', "'Tis grace hath brought me safe thus far,", 'And grace will lead me home.'],
    ['The Lord has promised good to me,', 'His Word my hope secures;', 'He will my Shield and Portion be,', 'As long as life endures.'],
    ['When we\'ve been there ten thousand years,', 'Bright shining as the sun,', "We've no less days to sing God's praise", 'Than when we\'d first begun.']
  ]
};

function defaultSchedules() {
  return [
    { id:'sch001', title:'Sunday Morning Service', date:'2026-12-07', time:'09:00', privacy:'public', mode:'one-way', desc:'Weekly Sunday service broadcast worldwide.', live:false },
    { id:'sch002', title:'Wednesday Bible Study', date:'2026-12-10', time:'19:00', privacy:'unlisted', mode:'interactive', desc:'Interactive Bible study for members.', live:false },
    { id:'sch003', title:'Youth Service: Next Gen', date:'2026-12-14', time:'16:00', privacy:'public', mode:'interactive', desc:'Youth-focused worship and teaching.', live:false }
  ];
}

function defaultMacros() {
  return [
    { id:'m001', name:'John 3:16 SmartSync', icon:'📖', actions:['Show verse John 3:16 on projector', 'Add verse overlay to program output', 'Switch to Pastor Camera', 'Show verse on stage monitor', 'Log action in timeline'] },
    { id:'m002', name:'Worship Start', icon:'🎵', actions:['Switch to Worship scene', 'Show lyrics slide 1 on projector', 'Fade in worship camera', 'Lower pastor mic channel'] },
    { id:'m003', name:'Offering Time', icon:'🙏', actions:['Switch to Offering scene', 'Show giving information graphic', 'Display offering announcement on projector', 'Unmute background music channel'] }
  ];
}

/* ── SECTION 3: UTILITIES ─────────────────────────────────── */
function esc(str) {
  const d = document.createElement('div');
  d.textContent = String(str);
  return d.innerHTML;
}

function el(tag, attrs = {}, children = []) {
  const e = document.createElement(tag);
  Object.entries(attrs).forEach(([k, v]) => {
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'data' && typeof v === 'object') Object.entries(v).forEach(([dk, dv]) => e.dataset[dk] = dv);
    else e.setAttribute(k, v);
  });
  children.forEach(c => {
    if (typeof c === 'string') e.appendChild(document.createTextNode(c));
    else if (c instanceof Node) e.appendChild(c);
  });
  return e;
}

function icon(name) {
  const icons = {
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
    video: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>',
    users: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>',
    bar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 00-3 3v8a3 3 0 006 0V4a3 3 0 00-3-3z"/><path d="M19 10v2a7 7 0 01-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    location: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    tv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="15" rx="2"/><polyline points="17 2 12 7 7 2"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="2" width="20" height="20" rx="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>',
    dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>',
    database: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>'
  };
  return icons[name] || '';
}

function iconEl(name, size = 18) {
  const span = document.createElement('span');
  span.className = 'icon';
  span.setAttribute('aria-hidden', 'true');
  span.innerHTML = icon(name);
  if (span.querySelector('svg')) {
    span.querySelector('svg').style.width = size + 'px';
    span.querySelector('svg').style.height = size + 'px';
  }
  return span;
}

function fmt(n) {
  if (n >= 1000000) return (n/1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n/1000).toFixed(1) + 'K';
  return String(n);
}

function showToast(msg, type = 'info', dur = 3500) {
  const r = document.getElementById('toast-region');
  if (!r) return;
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  t.setAttribute('role', 'status');
  r.appendChild(t);
  setTimeout(() => t.remove(), dur);
}

function copyToClipboard(text) {
  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => showToast('Link copied!', 'success')).catch(() => fallbackCopy(text));
  } else fallbackCopy(text);
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.focus(); ta.select();
  try { document.execCommand('copy'); showToast('Link copied!', 'success'); } catch { showToast('Could not copy link', 'error'); }
  document.body.removeChild(ta);
}

function generateICS(event) {
  const dtStart = event.date.replace(/-/g,'') + 'T' + event.time.replace(':','') + '00';
  const dtEnd = event.date.replace(/-/g,'') + 'T' + (parseInt(event.time)+2).toString().padStart(2,'0') + event.time.slice(2).replace(':','') + '00';
  const content = [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//AltarStream//EN',
    'BEGIN:VEVENT',
    'UID:' + event.id + '@altarstream',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g,'').split('.')[0] + 'Z',
    'DTSTART:' + dtStart,
    'DTEND:' + dtEnd,
    'SUMMARY:' + event.title,
    'DESCRIPTION:' + event.desc,
    'ORGANIZER:' + event.churchName,
    'END:VEVENT','END:VCALENDAR'
  ].join('\r\n');
  const blob = new Blob([content], { type: 'text/calendar' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = event.title.replace(/\s+/g,'-').toLowerCase() + '.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/* ── SECTION 4: ROUTER ────────────────────────────────────── */
const ROUTES = {
  home: renderHome,
  discover: renderDiscover,
  'church/:slug': renderChurch,
  'watch/:id': renderWatch,
  events: renderEvents,
  pricing: renderPricing,
  about: renderAbout,
  accessibility: renderAccessibility,
  privacy: renderPrivacy,
  dashboard: renderDashboard,
  studio: renderStudio
};

function navigate(hash) {
  window.location.hash = hash;
}

function handleRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '') || 'home';
  let routeKey = hash;
  let param = null;

  // Check parameterised routes
  if (hash.startsWith('church/')) { routeKey = 'church/:slug'; param = hash.replace('church/',''); }
  else if (hash.startsWith('watch/')) { routeKey = 'watch/:id'; param = hash.replace('watch/',''); }

  AppState.route = routeKey;
  AppState.routeParam = param;

  updateNavActive(hash);

  const root = document.getElementById('app-root');
  if (!root) return;

  // Cleanup previous page timers/listeners
  window.dispatchEvent(new CustomEvent('routeLeave'));

  root.innerHTML = '';
  const footer = document.getElementById('site-footer');

  if (routeKey === 'studio') {
    footer.style.display = 'none';
    renderStudio(root);
  } else {
    footer.style.display = '';
    const renderer = ROUTES[routeKey];
    if (renderer) renderer(root, param);
    else root.innerHTML = '<div class="container section"><div class="empty-state"><div class="empty-state-icon">404</div><h3>Page Not Found</h3><p>The page you\'re looking for doesn\'t exist.</p><a href="#/home" class="btn btn-primary">Go Home</a></div></div>';
  }

  window.scrollTo(0, 0);
}

function updateNavActive(hash) {
  document.querySelectorAll('.nav-link').forEach(a => {
    const route = a.dataset.route;
    a.classList.toggle('active', hash === route || hash.startsWith(route + '/'));
  });
}

/* ── SECTION 5: THEME ─────────────────────────────────────── */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  AppState.theme = t;
  safeSet('as_theme', t);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
    btn.innerHTML = t === 'dark'
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/></svg>';
  }
}

function toggleTheme() {
  applyTheme(AppState.theme === 'dark' ? 'light' : 'dark');
}

/* ── SECTION 6: HOME PAGE ─────────────────────────────────── */
function renderHome(root) {
  const liveChurches = DEMO_CHURCHES.filter(c => c.live);

  root.innerHTML = `
    <!-- HERO -->
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-bg">
        <div class="hero-grid" aria-hidden="true"></div>
        <div class="hero-glow hero-glow-1" aria-hidden="true"></div>
        <div class="hero-glow hero-glow-2" aria-hidden="true"></div>
      </div>
      <div class="hero-content">
        <div class="hero-text">
          <div class="hero-eyebrow" aria-label="Platform status">
            <span class="badge badge-live" aria-live="polite">${liveChurches.length} Live Now</span>
            &bull; Global Christian Network
          </div>
          <h1 class="hero-title" id="hero-title">
            One Church.<br>One Mission.
            <span class="accent">No Boundaries.</span>
          </h1>
          <p class="hero-desc">AltarStream empowers churches of every size to broadcast services, connect with congregations and reach people beyond their buildings — free or at low cost.</p>
          <div class="hero-ctas">
            <a href="#/discover" class="btn btn-primary btn-xl">Watch Live Services</a>
            <a href="#/dashboard" class="btn btn-secondary btn-xl">Start Broadcasting</a>
          </div>
          <div class="hero-stats" role="list" aria-label="Platform statistics">
            <div class="hero-stat" role="listitem"><div class="hero-stat-num">3,200+</div><div class="hero-stat-label">Churches</div></div>
            <div class="hero-stat" role="listitem"><div class="hero-stat-num">140+</div><div class="hero-stat-label">Countries</div></div>
            <div class="hero-stat" role="listitem"><div class="hero-stat-num">2.4M+</div><div class="hero-stat-label">Viewers</div></div>
            <div class="hero-stat" role="listitem"><div class="hero-stat-num">Free</div><div class="hero-stat-label">To Start</div></div>
          </div>
        </div>
        <div class="hero-visual" aria-hidden="true">
          <div class="hero-player-mock">
            <div class="hero-player-bg">
              <div class="hero-player-badge">
                <span class="badge badge-live">LIVE</span>
              </div>
              <div class="hero-play-icon" role="presentation">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="#0d1b2a"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              </div>
              <div class="hero-player-info">
                <div class="hero-church-info">
                  <div class="church-name">River of Life Fellowship</div>
                  <div class="church-viewers">4,312 watching now</div>
                </div>
                <div class="hero-viewer-avatars">
                  <div class="hero-avatar" style="background:#1a4a7a">G</div>
                  <div class="hero-avatar" style="background:#4a1a7a">M</div>
                  <div class="hero-avatar" style="background:#1a7a4a">S</div>
                  <div class="hero-avatar" style="background:#7a4a1a">+</div>
                </div>
              </div>
            </div>
          </div>
          <div class="hero-floating-cards">
            <div class="hero-float-card">
              <span class="float-icon">🎙️</span>
              <div><div class="float-text">Studio Live</div><div class="float-sub">Recording &amp; Broadcasting</div></div>
            </div>
            <div class="hero-float-card">
              <span class="float-icon">📖</span>
              <div><div class="float-text">SmartSync™ Active</div><div class="float-sub">John 3:16 on projector</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- LIVE NOW ROW -->
    <section class="live-row" aria-labelledby="live-now-title">
      <div class="container">
        <div class="live-row-title">
          <span class="badge badge-live" aria-hidden="true">LIVE</span>
          <h2 id="live-now-title">Happening Right Now</h2>
        </div>
        <div class="scroll-row" id="live-scroll" role="list" aria-label="Live broadcasts">
        </div>
      </div>
    </section>

    <!-- UPCOMING -->
    <section class="section" aria-labelledby="upcoming-title">
      <div class="container">
        <div class="section-header">
          <span class="section-label">Schedule</span>
          <h2 class="section-title" id="upcoming-title">Upcoming Services</h2>
          <p class="section-desc">Don't miss these scheduled broadcasts — set a reminder and get notified when they go live.</p>
        </div>
        <div class="grid-3" id="upcoming-grid"></div>
        <div class="text-center" style="margin-top:var(--space-8)"><a href="#/events" class="btn btn-secondary">View All Events</a></div>
      </div>
    </section>

    <!-- FEATURED SERMONS -->
    <section class="section" style="background:var(--bg-secondary)" aria-labelledby="sermons-title">
      <div class="container">
        <div class="section-header">
          <span class="section-label">Featured</span>
          <h2 class="section-title" id="sermons-title">Recent Sermons</h2>
          <p class="section-desc">Watch powerful messages from churches around the world.</p>
        </div>
        <div class="grid-4" id="sermon-grid"></div>
        <div class="text-center" style="margin-top:var(--space-8)"><a href="#/discover" class="btn btn-secondary">Discover More</a></div>
      </div>
    </section>

    <!-- HOW IT WORKS -->
    <section class="section" aria-labelledby="how-title">
      <div class="container">
        <div class="section-header">
          <span class="section-label">Simple Setup</span>
          <h2 class="section-title" id="how-title">Be Live in Minutes</h2>
          <p class="section-desc">No expensive equipment required. Just a device with a camera and internet connection.</p>
        </div>
        <div class="how-it-works-grid">
          <div class="how-step">
            <div class="how-step-num" aria-hidden="true">1</div>
            <h3>Create Your Channel</h3>
            <p>Register your church, complete your profile, and get your dedicated AltarStream channel page instantly.</p>
          </div>
          <div class="how-step">
            <div class="how-step-num" aria-hidden="true">2</div>
            <h3>Open the Studio</h3>
            <p>Launch AltarStream Studio in your browser. Connect your camera, mic and screen. Add graphics, Bible verses and lyrics.</p>
          </div>
          <div class="how-step">
            <div class="how-step-num" aria-hidden="true">3</div>
            <h3>Go Live Globally</h3>
            <p>Broadcast to your congregation and the world. Interact with viewers in real time, record automatically, and publish replays.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- FEATURES -->
    <section class="section" style="background:var(--bg-secondary)" aria-labelledby="features-title">
      <div class="container">
        <div class="section-header">
          <span class="section-label">What You Get</span>
          <h2 class="section-title" id="features-title">Everything a Church Needs</h2>
          <p class="section-desc">One integrated platform from broadcast production to digital fellowship.</p>
        </div>
        <div class="features-grid">
          ${[
            ['video','Live Streaming','Broadcast your services live in HD to audiences worldwide. Automatic recording, replays and playlists included.'],
            ['film','AltarStream Studio','Professional browser-based production studio with camera switching, graphics, audio mixing and SmartSync automation.'],
            ['music','Worship Lyrics','Display song lyrics slide-by-slide on the projector window and stage monitor, synced with the online broadcast.'],
            ['book','Bible Verse Overlays','Trigger professional verse graphics from your built-in verse library. Appear simultaneously on stream and projector.'],
            ['users','Digital Fellowship','Live chat, prayer requests, testimonies, polls, Q&A and reactions to make online viewers feel truly connected.'],
            ['bar','Analytics','Track viewers, watch time, engagement and growth across all your broadcasts with clear visual reports.'],
            ['tv','Multi-Screen Presentation','Control projector and stage monitor windows independently from one dashboard — dual-monitor ready.'],
            ['shield','Moderation Tools','Banned words, slow mode, waiting rooms and role-based team permissions to keep your broadcasts safe.'],
            ['dollar','Digital Giving','Collect tithes and offerings online with transparent giving flows. Clear donation prompts during broadcasts.'],
          ].map(([ico,title,desc]) => `
            <div class="feature-card">
              <div class="feature-icon"><span aria-hidden="true">${icon(ico)}</span></div>
              <h3>${esc(title)}</h3>
              <p>${esc(desc)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </section>

    <!-- FREE TIER -->
    <section class="section" aria-labelledby="free-title">
      <div class="container-sm" style="text-align:center">
        <span class="section-label">Free Forever</span>
        <h2 class="section-title" id="free-title">Start Broadcasting — No Credit Card Needed</h2>
        <p class="section-desc" style="margin-bottom:var(--space-10)">Our free tier is genuinely useful, not crippled. Small churches can broadcast, record and reach their congregation without paying anything.</p>
        <div class="grid-3" style="text-align:left;margin-bottom:var(--space-10)">
          ${[
            ['1 live channel','Up to 2 cameras in Studio','10GB recording storage','Live chat and reactions','Bible verse and lyrics overlays','Basic analytics'],
            ['HD streaming (720p)','Automatic recording and replay','Public church channel page','3 scheduled broadcasts','Email invite links','Follow and notification system'],
            ['Free for small churches','No watermarks on stream','Public discover listing','3 team members','Basic moderation tools','Upgrade anytime']
          ].map(group => `<div class="panel-card">${group.map(f => `<div class="pricing-feat"><span class="pricing-feat-icon yes" aria-hidden="true">${icon('check')}</span>${esc(f)}</div>`).join('')}</div>`).join('')}
        </div>
        <a href="#/pricing" class="btn btn-secondary" style="margin-right:var(--space-4)">Compare All Plans</a>
        <a href="#/dashboard" class="btn btn-primary btn-lg">Get Started Free</a>
      </div>
    </section>
  `;

  // Populate live scroll
  const liveScroll = document.getElementById('live-scroll');
  if (liveScroll) {
    liveChurches.forEach(c => {
      const item = document.createElement('div');
      item.className = 'scroll-item card';
      item.setAttribute('role', 'listitem');
      item.innerHTML = `
        <div class="church-card-thumb">
          <div class="church-card-thumb-bg" style="background:linear-gradient(135deg,${esc(c.color)} 0%,${esc(c.accent)}44 100%)"></div>
          <div class="church-card-logo-wrap">
            <div class="church-logo-circle" style="background:${esc(c.color)}">${esc(c.abbr)}</div>
          </div>
          <div class="church-card-info">
            <span class="badge badge-live">LIVE</span>
            <span style="font-size:.78rem;color:var(--text-secondary)">${esc(fmt(c.viewers))} watching</span>
          </div>
        </div>
        <div class="card-body">
          <div class="card-title">${esc(c.name)}</div>
          <div class="card-meta"><span>${esc(c.flag)} ${esc(c.city)}, ${esc(c.country)}</span></div>
          <div style="margin-top:var(--space-3)">
            <a href="#/church/${esc(c.slug)}" class="btn btn-primary btn-sm">Watch Live</a>
          </div>
        </div>`;
      liveScroll.appendChild(item);
    });
  }

  // Populate upcoming
  const upcomingGrid = document.getElementById('upcoming-grid');
  if (upcomingGrid) {
    DEMO_EVENTS.slice(0,3).forEach(ev => {
      const dateParts = ev.date.split('-');
      const dateObj = new Date(ev.date);
      const mon = dateObj.toLocaleDateString('en',{month:'short'});
      const day = dateParts[2];
      const item = document.createElement('div');
      item.className = 'card';
      item.innerHTML = `
        <div class="card-body">
          <div class="flex gap-4" style="align-items:flex-start">
            <div class="event-date-block">
              <div class="event-date-day">${esc(day)}</div>
              <div class="event-date-mon">${esc(mon)}</div>
            </div>
            <div>
              <div class="card-title">${esc(ev.title)}</div>
              <div class="card-meta"><span>${esc(ev.churchName)}</span><span>${esc(ev.time)} ${esc(ev.timezone)}</span></div>
              <div style="margin-top:var(--space-3);display:flex;gap:var(--space-2)">
                <a href="#/church/${esc(ev.churchSlug)}" class="btn btn-sm btn-secondary">Channel</a>
                <button class="btn btn-sm btn-ghost home-remind-btn" data-remind-id="${esc(ev.id)}">Remind me</button>
              </div>
            </div>
          </div>
        </div>`;
      upcomingGrid.appendChild(item);
    });
    upcomingGrid.querySelectorAll('.home-remind-btn').forEach(btn => {
      btn.addEventListener('click', () => setReminderForEvent(btn.dataset.remindId));
    });
  }

  // Populate sermons
  const sermonGrid = document.getElementById('sermon-grid');
  if (sermonGrid) {
    DEMO_SERMONS.slice(0,8).forEach(s => {
      const item = document.createElement('div');
      item.className = 'card';
      item.innerHTML = `
        <a href="#/watch/${esc(s.id)}" class="church-card-thumb" style="display:block" aria-label="Watch ${esc(s.title)}">
          <div class="church-card-thumb-bg" style="background:${esc(s.thumbnail)}"></div>
          <div class="church-card-logo-wrap">
            <div class="church-logo-circle" style="background:${esc(s.thumbnail)}">▶</div>
          </div>
          <div class="church-card-info">
            <span style="font-size:.72rem;color:var(--text-secondary)">${esc(s.duration)}</span>
            <span style="font-size:.72rem;color:var(--text-secondary)">${esc(fmt(s.views))} views</span>
          </div>
        </a>
        <div class="card-body">
          <div class="card-title">${esc(s.title)}</div>
          <div class="card-meta"><span>${esc(s.speaker)}</span><span>${esc(s.date)}</span></div>
        </div>`;
      sermonGrid.appendChild(item);
    });
  }
}

/* ── SECTION 7: DISCOVER PAGE ─────────────────────────────── */
function renderDiscover(root) {
  root.innerHTML = `
    <div class="discover-header">
      <div class="container">
        <h1 class="discover-title">Discover Churches &amp; Broadcasts</h1>
        <p style="color:var(--text-secondary);margin-bottom:var(--space-5)">Search thousands of churches and ministries streaming globally.</p>
        <div class="search-bar" role="search">
          <div class="search-input-wrap">
            <span aria-hidden="true">${icon('link')}</span>
            <input type="search" class="search-input" id="discover-search" placeholder="Search churches, sermons, speakers..." aria-label="Search churches and broadcasts" autocomplete="off" />
          </div>
          <button class="btn btn-primary search-btn" id="discover-search-btn" aria-label="Search">Search</button>
        </div>
        <div class="filter-tabs" role="group" aria-label="Filter broadcasts">
          <button class="filter-tab active" data-filter="all">All</button>
          <button class="filter-tab" data-filter="live">🔴 Live Now</button>
          <button class="filter-tab" data-filter="upcoming">Upcoming</button>
          <button class="filter-tab" data-filter="sermons">Sermons</button>
          <button class="filter-tab" data-filter="worship">Worship</button>
          <button class="filter-tab" data-filter="bible-study">Bible Study</button>
          <button class="filter-tab" data-filter="prayer">Prayer</button>
          <button class="filter-tab" data-filter="youth">Youth</button>
          <button class="filter-tab" data-filter="conference">Conference</button>
        </div>
      </div>
    </div>
    <div class="container section-sm">
      <div id="discover-results" class="grid-auto" aria-live="polite" aria-label="Search results"></div>
    </div>
  `;

  let currentFilter = 'all';
  let searchQuery = '';

  function renderResults() {
    const results = document.getElementById('discover-results');
    if (!results) return;
    results.innerHTML = '';
    let churches = [...DEMO_CHURCHES];
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      churches = churches.filter(c => c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q) || c.denomination.toLowerCase().includes(q) || c.desc.toLowerCase().includes(q));
    }
    if (currentFilter === 'live') churches = churches.filter(c => c.live);
    else if (currentFilter === 'upcoming') churches = churches.filter(c => !c.live);

    if (churches.length === 0) {
      results.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><div class="empty-state-icon">🔍</div><h3>No results found</h3><p>Try a different search term or filter.</p></div>';
      return;
    }

    churches.forEach(c => {
      const isFollowed = AppState.followed.includes(c.slug);
      const card = document.createElement('div');
      card.className = 'card church-card';
      card.innerHTML = `
        <div class="church-card-thumb">
          <div class="church-card-thumb-bg" style="background:linear-gradient(135deg,${esc(c.color)} 0%,${esc(c.accent)}44 100%)"></div>
          <div class="church-card-logo-wrap">
            <div class="church-logo-circle" style="background:${esc(c.color)}">${esc(c.abbr)}</div>
          </div>
          <div class="church-card-info">
            ${c.live ? `<span class="badge badge-live">LIVE · ${esc(fmt(c.viewers))}</span>` : '<span class="badge badge-upcoming">Upcoming</span>'}
            <span style="font-size:.72rem;color:var(--text-secondary)">${esc(c.flag)}</span>
          </div>
        </div>
        <div class="church-card-body">
          <div class="church-card-name">${esc(c.name)}</div>
          <div class="church-card-loc">${icon('location')}<span>${esc(c.city)}, ${esc(c.country)}</span> &bull; ${esc(c.denomination)}</div>
          <div class="church-card-desc">${esc(c.desc)}</div>
          <div class="church-card-footer">
            <span class="church-card-followers">${esc(fmt(c.followers))} followers</span>
            <div style="display:flex;gap:var(--space-2)">
              <button class="btn btn-sm btn-ghost follow-btn" data-slug="${esc(c.slug)}" aria-pressed="${isFollowed}" aria-label="${isFollowed ? 'Unfollow' : 'Follow'} ${esc(c.name)}">${isFollowed ? 'Following ✓' : 'Follow'}</button>
              <a href="#/church/${esc(c.slug)}" class="btn btn-sm btn-primary">Visit</a>
            </div>
          </div>
        </div>`;
      results.appendChild(card);
    });

    // Follow buttons
    results.querySelectorAll('.follow-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.slug;
        const idx = AppState.followed.indexOf(slug);
        if (idx === -1) { AppState.followed.push(slug); btn.textContent = 'Following ✓'; btn.setAttribute('aria-pressed','true'); showToast('Church followed!','success'); }
        else { AppState.followed.splice(idx,1); btn.textContent = 'Follow'; btn.setAttribute('aria-pressed','false'); showToast('Unfollowed','info'); }
        saveState();
      });
    });
  }

  // Filters
  root.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      root.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentFilter = tab.dataset.filter;
      renderResults();
    });
  });

  // Search
  const searchInput = root.querySelector('#discover-search');
  const searchBtn = root.querySelector('#discover-search-btn');
  if (searchInput) {
    searchInput.addEventListener('input', () => { searchQuery = searchInput.value; renderResults(); });
    searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') renderResults(); });
  }
  if (searchBtn) searchBtn.addEventListener('click', renderResults);

  renderResults();
}

/* ── SECTION 8: CHURCH CHANNEL PAGE ──────────────────────────*/
function renderChurch(root, slug) {
  const church = DEMO_CHURCHES.find(c => c.slug === slug);
  if (!church) {
    root.innerHTML = '<div class="container section"><div class="empty-state"><div class="empty-state-icon">⛪</div><h3>Church Not Found</h3><p>This channel doesn\'t exist.</p><a href="#/discover" class="btn btn-primary">Browse Churches</a></div></div>';
    return;
  }
  const isFollowed = AppState.followed.includes(slug);
  const churchSermons = DEMO_SERMONS.filter(s => s.churchSlug === slug);
  const churchEvents = DEMO_EVENTS.filter(e => e.churchSlug === slug);

  root.innerHTML = `
    <div class="channel-banner">
      <div class="channel-banner-bg" style="background:linear-gradient(135deg,${esc(church.color)} 0%,${esc(church.accent)}66 60%,${esc(church.color)} 100%)"></div>
    </div>
    <div class="container">
      <div class="channel-info">
        <div class="channel-header">
          <div class="channel-logo" style="background:${esc(church.color)}" role="img" aria-label="${esc(church.name)} logo">${esc(church.abbr)}</div>
          <div>
            <div class="channel-name">${esc(church.name)}</div>
            <div class="channel-meta">
              <span>${esc(church.flag)} ${esc(church.city)}, ${esc(church.country)}</span>
              <span>${esc(church.denomination)}</span>
              <span>${esc(fmt(church.followers))} followers</span>
              ${church.live ? `<span class="badge badge-live">LIVE NOW · ${esc(fmt(church.viewers))}</span>` : ''}
            </div>
          </div>
          <div style="margin-left:auto;display:flex;gap:var(--space-3);align-items:center;flex-wrap:wrap">
            <button class="btn btn-secondary follow-channel-btn" aria-pressed="${isFollowed}" aria-label="${isFollowed ? 'Unfollow' : 'Follow'} ${esc(church.name)}" id="follow-btn">${isFollowed ? '✓ Following' : 'Follow'}</button>
            <button class="btn btn-ghost" id="share-channel-btn" aria-label="Share this church channel">${icon('share')} Share</button>
            ${church.live ? `<a href="#/watch/${esc(slug)}-live" class="btn btn-primary">▶ Watch Live</a>` : ''}
          </div>
        </div>
        <nav class="channel-tabs" aria-label="Channel sections">
          <button class="channel-tab active" data-tab="home">Home</button>
          <button class="channel-tab" data-tab="videos">Videos</button>
          <button class="channel-tab" data-tab="events">Events</button>
          <button class="channel-tab" data-tab="about">About</button>
          <button class="channel-tab" data-tab="giving">Give</button>
        </nav>
        <div id="channel-tab-content"></div>
      </div>
    </div>
  `;

  function showTab(tab) {
    root.querySelectorAll('.channel-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === tab));
    const content = document.getElementById('channel-tab-content');
    if (!content) return;
    if (tab === 'home') {
      content.innerHTML = `
        ${church.live ? `
        <div class="panel-card" style="margin-bottom:var(--space-6)">
          <div class="panel-card-title">🔴 Live Now</div>
          <div class="player-wrap"><div class="player-fallback" style="background:#000;color:#fff;padding:var(--space-8);text-align:center;min-height:300px;border-radius:var(--radius-md);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:var(--space-4)">
            <div class="badge badge-live">LIVE</div>
            <p>Live stream embed would appear here.</p>
            <p class="text-sm text-muted">Set a stream destination in the Dashboard to embed YouTube/Vimeo/HLS.</p>
            <a href="#/watch/${esc(slug)}-live" class="btn btn-primary">Join Stream</a>
          </div></div>
        </div>` : ''}
        <div class="panel-card">
          <div class="panel-card-title">About ${esc(church.name)}</div>
          <p style="color:var(--text-secondary);line-height:1.8">${esc(church.desc)}</p>
        </div>
        ${churchSermons.length > 0 ? `
        <div class="panel-card">
          <div class="panel-card-title">Recent Sermons</div>
          <div class="grid-auto">
            ${churchSermons.map(s => `
              <a href="#/watch/${esc(s.id)}" class="card" style="text-decoration:none" aria-label="Watch ${esc(s.title)}">
                <div class="church-card-thumb" style="height:120px">
                  <div class="church-card-thumb-bg" style="background:${esc(s.thumbnail)}"></div>
                  <div class="church-card-logo-wrap"><div style="font-size:2rem;color:rgba(255,255,255,.5)">▶</div></div>
                  <div class="church-card-info"><span style="font-size:.72rem;color:var(--text-secondary)">${esc(s.duration)}</span></div>
                </div>
                <div class="card-body">
                  <div class="card-title" style="font-size:.88rem">${esc(s.title)}</div>
                  <div class="card-meta"><span>${esc(s.date)}</span><span>${esc(fmt(s.views))} views</span></div>
                </div>
              </a>`).join('')}
          </div>
        </div>` : ''}
      `;
    } else if (tab === 'videos') {
      content.innerHTML = `<div class="panel-card"><div class="panel-card-title">Video Library</div>
        ${churchSermons.length > 0 ? `<div class="grid-auto">${churchSermons.map(s => `
          <a href="#/watch/${esc(s.id)}" class="card" style="text-decoration:none">
            <div class="church-card-thumb" style="height:140px">
              <div class="church-card-thumb-bg" style="background:${esc(s.thumbnail)}"></div>
              <div class="church-card-logo-wrap"><div style="font-size:2rem;color:rgba(255,255,255,.5)">▶</div></div>
              <div class="church-card-info"><span class="text-xs text-muted">${esc(s.duration)}</span><span class="text-xs text-muted">${esc(fmt(s.views))} views</span></div>
            </div>
            <div class="card-body">
              <div class="card-title">${esc(s.title)}</div>
              <div class="card-meta"><span>${esc(s.speaker)}</span><span>${esc(s.date)}</span></div>
            </div>
          </a>`).join('')}</div>` : '<div class="empty-state"><div class="empty-state-icon">📹</div><h3>No videos yet</h3><p>Check back after their next service.</p></div>'}
      </div>`;
    } else if (tab === 'events') {
      content.innerHTML = `<div class="panel-card"><div class="panel-card-title">Upcoming Events</div>
        ${churchEvents.length > 0 ? churchEvents.map(ev => {
          const d = new Date(ev.date);
          return `<div class="event-card" style="margin-bottom:var(--space-4)">
            <div class="event-date-block"><div class="event-date-day">${d.getDate()}</div><div class="event-date-mon">${d.toLocaleDateString('en',{month:'short'})}</div></div>
            <div class="event-info">
              <h3>${esc(ev.title)}</h3>
              <p>${esc(ev.desc)}</p>
              <div class="event-meta">
                <span class="event-meta-item">${icon('calendar')} ${esc(ev.time)} ${esc(ev.timezone)}</span>
                ${ev.virtual ? '<span class="event-meta-item">🌐 Online</span>' : ''}
                ${ev.inPerson ? '<span class="event-meta-item">📍 In Person</span>' : ''}
              </div>
              <div style="margin-top:var(--space-3);display:flex;gap:var(--space-2)">
                <button class="btn btn-sm btn-ghost ch-remind-btn" data-remind-id="${esc(ev.id)}">Set Reminder</button>
                <button class="btn btn-sm btn-secondary ch-ics-btn" data-ics-id="${esc(ev.id)}">Add to Calendar</button>
              </div>
            </div>
          </div>`;
        }).join('') : '<div class="empty-state"><div class="empty-state-icon">📅</div><h3>No upcoming events</h3></div>'}
      </div>`;
      content.querySelectorAll('.ch-remind-btn').forEach(btn => {
        btn.addEventListener('click', () => setReminderForEvent(btn.dataset.remindId));
      });
      content.querySelectorAll('.ch-ics-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const ev = churchEvents.find(e => e.id === btn.dataset.icsId);
          if (ev) generateICS(ev);
        });
      });
    } else if (tab === 'about') {
      content.innerHTML = `<div class="panel-card"><div class="panel-card-title">About This Church</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--space-6)">
          <div>
            <h3 style="font-size:.85rem;color:var(--text-muted);margin-bottom:var(--space-3);text-transform:uppercase;letter-spacing:.08em">Mission</h3>
            <p style="color:var(--text-secondary);line-height:1.8;margin-bottom:var(--space-5)">${esc(church.desc)}</p>
            <h3 style="font-size:.85rem;color:var(--text-muted);margin-bottom:var(--space-3);text-transform:uppercase;letter-spacing:.08em">Denomination</h3>
            <p style="color:var(--text-secondary);margin-bottom:var(--space-5)">${esc(church.denomination)}</p>
          </div>
          <div>
            <h3 style="font-size:.85rem;color:var(--text-muted);margin-bottom:var(--space-3);text-transform:uppercase;letter-spacing:.08em">Location</h3>
            <p style="color:var(--text-secondary);margin-bottom:var(--space-5)">${esc(church.flag)} ${esc(church.city)}, ${esc(church.country)}</p>
            <h3 style="font-size:.85rem;color:var(--text-muted);margin-bottom:var(--space-3);text-transform:uppercase;letter-spacing:.08em">Followers</h3>
            <p style="color:var(--gold);font-family:var(--font-serif);font-size:1.5rem;font-weight:700">${esc(fmt(church.followers))}</p>
          </div>
        </div>
      </div>`;
    } else if (tab === 'giving') {
      content.innerHTML = `
        <div class="panel-card">
          <div class="panel-card-title">Support ${esc(church.name)}</div>
          <div class="badge badge-demo" style="margin-bottom:var(--space-5)">Demo Mode — No real payments processed</div>
          <p style="color:var(--text-secondary);margin-bottom:var(--space-6);line-height:1.8">Your generosity enables ${esc(church.name)} to continue broadcasting and reaching people around the world. This is a demonstration — a real production backend would connect to a payment provider like Stripe or PayStack.</p>
          <div class="giving-card">
            <h3 style="margin-bottom:var(--space-5);font-size:1.1rem">Select an Amount</h3>
            <div class="giving-amounts">
              ${['$10','$25','$50','$100','$250','Custom'].map(a => `<button class="amount-btn" data-amount="${esc(a)}">${esc(a)}</button>`).join('')}
            </div>
            <div id="custom-amount-wrap" style="display:none;margin-bottom:var(--space-5)">
              <label class="form-label" for="custom-amt">Enter Amount</label>
              <input type="number" id="custom-amt" class="form-input" min="1" placeholder="Enter amount in USD" />
            </div>
            <button class="btn btn-primary" style="width:100%;margin-top:var(--space-4)" id="give-btn">Give Now (Demo)</button>
            <p class="text-xs text-muted" style="margin-top:var(--space-3);text-align:center">🔒 This is a demo. No real payment will be processed.</p>
          </div>
        </div>`;
      // Giving interactions
      content.querySelectorAll('.amount-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          content.querySelectorAll('.amount-btn').forEach(b => b.classList.remove('selected'));
          btn.classList.add('selected');
          const customWrap = document.getElementById('custom-amount-wrap');
          if (customWrap) customWrap.style.display = btn.dataset.amount === 'Custom' ? 'block' : 'none';
        });
      });
      const giveBtn = document.getElementById('give-btn');
      if (giveBtn) {
        giveBtn.addEventListener('click', () => {
          showToast('Thank you! In a real app, you\'d be redirected to a secure payment page.', 'info', 5000);
        });
      }
    }
  }

  root.querySelectorAll('.channel-tab').forEach(tab => {
    tab.addEventListener('click', () => showTab(tab.dataset.tab));
  });

  // Follow
  const followBtn = document.getElementById('follow-btn');
  if (followBtn) {
    followBtn.addEventListener('click', () => {
      const idx = AppState.followed.indexOf(slug);
      if (idx === -1) { AppState.followed.push(slug); followBtn.textContent = '✓ Following'; followBtn.setAttribute('aria-pressed','true'); showToast('Following '+church.name,'success'); }
      else { AppState.followed.splice(idx,1); followBtn.textContent = 'Follow'; followBtn.setAttribute('aria-pressed','false'); showToast('Unfollowed','info'); }
      saveState();
    });
  }

  // Share
  const shareBtn = document.getElementById('share-channel-btn');
  if (shareBtn) shareBtn.addEventListener('click', () => {
    const url = 'https://altarstream.example.com/#/church/' + slug;
    copyToClipboard(url);
  });

  showTab('home');
}

/* ── SECTION 9: WATCH PAGE ────────────────────────────────── */
function renderWatch(root, id) {
  const sermon = DEMO_SERMONS.find(s => s.id === id);
  const church = sermon ? DEMO_CHURCHES.find(c => c.slug === sermon.churchSlug) : null;
  const broadcastDest = AppState.broadcastDest;
  const isLive = id && id.includes('-live');

  let captionsOn = false;
  let captionIndex = 0;
  let captionInterval = null;
  let pollVoted = false;
  let pollData = JSON.parse(JSON.stringify(DEMO_POLL));
  let chatMessages = [...DEMO_CHAT];
  let currentChatTab = 'chat';
  let lyricsSlide = 0;
  let activeTab = 'chat';

  root.innerHTML = `
    <div class="ticker" aria-live="polite" role="marquee" aria-label="Announcements">
      <div class="ticker-label">ANNOUNCEMENTS</div>
      <div class="ticker-track">
        <span class="ticker-item">📅 Sunday Service: 9:00 AM — All Welcome</span>
        <span class="ticker-item">🙏 Prayer Meeting: Wednesday 7 PM</span>
        <span class="ticker-item">📖 Bible Study Series: Book of Romans — Every Thursday</span>
        <span class="ticker-item">🎵 Youth Worship Night: Friday 6 PM</span>
        <span class="ticker-item">📅 Sunday Service: 9:00 AM — All Welcome</span>
        <span class="ticker-item">🙏 Prayer Meeting: Wednesday 7 PM</span>
        <span class="ticker-item">📖 Bible Study Series: Book of Romans — Every Thursday</span>
        <span class="ticker-item">🎵 Youth Worship Night: Friday 6 PM</span>
      </div>
    </div>
    <div class="watch-layout">
      <div class="watch-main">
        <div class="player-wrap" id="player-wrap">
          ${renderPlayerArea(sermon, church, broadcastDest, isLive)}
        </div>
        ${captionsOn ? `<div id="captions-bar" style="background:#000;color:#fff;text-align:center;padding:var(--space-3);font-size:.9rem" aria-live="assertive" role="status">${esc(DEMO_CAPTIONS[0])}</div>` : '<div id="captions-bar" style="display:none" aria-live="assertive" role="status"></div>'}
        <div class="watch-info">
          <h1 class="watch-title">${esc(sermon ? sermon.title : (isLive ? 'Live Service' : 'Video'))}</h1>
          <div class="watch-meta">
            <div class="card-meta">
              ${sermon ? `<span>${esc(sermon.speaker)}</span><span>${esc(sermon.date)}</span><span>${esc(fmt(sermon.views))} views</span>` : ''}
              ${isLive ? '<span class="badge badge-live">LIVE</span>' : ''}
            </div>
            <div class="watch-actions">
              <button class="btn btn-sm btn-ghost" id="caption-toggle" aria-pressed="false" aria-label="Toggle captions">CC Captions</button>
              <button class="btn btn-sm btn-ghost" id="theater-btn" aria-label="Toggle theater mode">⛶ Theater</button>
              <button class="btn btn-sm btn-ghost" id="share-watch-btn">${icon('share')} Share</button>
              ${sermon ? `<button class="btn btn-sm btn-ghost" id="remind-watch-btn">${icon('bell')} Remind me</button>` : ''}
            </div>
          </div>
        </div>
        <!-- SHARE ROW -->
        <div id="share-panel" style="display:none;padding:var(--space-5) var(--space-6);border-bottom:1px solid var(--border)">
          <h3 style="font-size:.9rem;margin-bottom:var(--space-4)">Share this broadcast</h3>
          <div class="share-row">
            <button class="share-btn share-whatsapp" data-share="whatsapp">WhatsApp</button>
            <button class="share-btn share-facebook" data-share="facebook">Facebook</button>
            <button class="share-btn share-twitter" data-share="twitter">X / Twitter</button>
            <button class="share-btn share-email" data-share="email">Email</button>
            <button class="share-btn share-copy" data-share="copy">Copy Link</button>
          </div>
        </div>
        <!-- LANGUAGE SELECTOR -->
        <div style="padding:var(--space-4) var(--space-6);border-bottom:1px solid var(--border);display:flex;align-items:center;gap:var(--space-4);flex-wrap:wrap">
          <label class="form-label" for="lang-select" style="margin:0;white-space:nowrap">🌐 Language:</label>
          <select id="lang-select" aria-label="Select interpretation language" style="max-width:200px">
            <option value="en">English (Original)</option>
            <option value="fr">Français (Demo)</option>
            <option value="es">Español (Demo)</option>
            <option value="pt">Português (Demo)</option>
            <option value="sw">Kiswahili (Demo)</option>
            <option value="yo">Yoruba (Demo)</option>
            <option value="ha">Hausa (Demo)</option>
          </select>
          <span class="badge badge-demo" title="In production, this connects to a live interpreter audio channel">Demo Mode</span>
          <label class="form-label" for="quality-select" style="margin:0;white-space:nowrap">📺 Quality:</label>
          <select id="quality-select" aria-label="Select video quality" style="max-width:150px">
            <option value="auto">Auto</option>
            <option value="1080">1080p HD</option>
            <option value="720">720p HD</option>
            <option value="480">480p</option>
            <option value="360">360p</option>
            <option value="240">240p (Low data)</option>
          </select>
        </div>
        ${church ? `
        <div style="padding:var(--space-5) var(--space-6);border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:var(--space-4)">
          <div style="display:flex;align-items:center;gap:var(--space-4)">
            <div style="width:48px;height:48px;border-radius:50%;background:${esc(church.color)};display:flex;align-items:center;justify-content:center;font-weight:700;color:#fff;font-size:.85rem">${esc(church.abbr)}</div>
            <div>
              <div style="font-weight:700">${esc(church.name)}</div>
              <div class="text-sm text-muted">${esc(fmt(church.followers))} followers · ${esc(church.city)}, ${esc(church.country)}</div>
            </div>
          </div>
          <div style="display:flex;gap:var(--space-3)">
            <button class="btn btn-secondary btn-sm" id="follow-watch-btn" aria-pressed="${AppState.followed.includes(church.slug)}">${AppState.followed.includes(church.slug) ? '✓ Following' : 'Follow'}</button>
            <a href="#/church/${esc(church.slug)}" class="btn btn-ghost btn-sm">Visit Channel</a>
          </div>
        </div>` : ''}
      </div>
      <!-- SIDEBAR -->
      <div class="watch-sidebar">
        <div class="reactions-row" aria-label="Reactions" role="group">
          ${['🙏','❤️','🔥','👏','😭'].map(r => `<button class="reaction-btn" aria-label="React with ${r}">${r}</button>`).join('')}
        </div>
        <div class="chat-tabs" role="tablist" aria-label="Interaction tabs">
          <button class="chat-tab-btn active" role="tab" aria-selected="true" data-tab="chat" aria-controls="chat-panel-chat" id="tab-chat">Live Chat</button>
          <button class="chat-tab-btn" role="tab" aria-selected="false" data-tab="prayer" aria-controls="chat-panel-prayer" id="tab-prayer">Prayer</button>
          <button class="chat-tab-btn" role="tab" aria-selected="false" data-tab="qa" aria-controls="chat-panel-qa" id="tab-qa">Q&amp;A</button>
        </div>
        <div class="chat-panel" id="chat-panel-chat" role="tabpanel" aria-labelledby="tab-chat">
          <div class="chat-messages" id="chat-messages" aria-live="polite" aria-label="Live chat messages" aria-relevant="additions"></div>
          <div class="chat-input-row">
            <input type="text" class="chat-input" id="chat-input" placeholder="Say something..." aria-label="Type a chat message" maxlength="200" autocomplete="off" />
            <button class="btn btn-primary chat-send-btn" id="chat-send" aria-label="Send message">Send</button>
          </div>
        </div>
        <div class="chat-panel" id="chat-panel-prayer" role="tabpanel" aria-labelledby="tab-prayer" style="display:none">
          <div class="chat-messages" id="prayer-msgs" aria-live="polite">
            <div class="chat-msg pinned"><div class="chat-msg-name">📌 Pinned Prayer</div><div class="chat-msg-text">Lord, we lift every viewer today. Bring healing, peace and breakthrough in Jesus' name.</div></div>
            <div class="chat-msg"><div class="chat-msg-name">Sister Amara</div><div class="chat-msg-text">Please pray for my husband's healing</div></div>
            <div class="chat-msg"><div class="chat-msg-name">Brother Kofi</div><div class="chat-msg-text">Pray for financial breakthrough</div></div>
            <div class="chat-msg"><div class="chat-msg-name">James K.</div><div class="chat-msg-text">Praying for peace in my family</div></div>
          </div>
          <div class="chat-input-row">
            <input type="text" class="chat-input" id="prayer-input" placeholder="Share a prayer request..." aria-label="Type a prayer request" maxlength="300" />
            <button class="btn btn-primary chat-send-btn" id="prayer-send">🙏</button>
          </div>
        </div>
        <div class="chat-panel" id="chat-panel-qa" role="tabpanel" aria-labelledby="tab-qa" style="display:none">
          <div class="chat-messages" id="qa-msgs" aria-live="polite">
            <div class="chat-msg"><div class="chat-msg-name">Maria L.</div><div class="chat-msg-text">Can you share the notes from today?</div></div>
            <div class="chat-msg"><div class="chat-msg-name">Emmanuel T.</div><div class="chat-msg-text">What translation of the Bible are you using?</div></div>
          </div>
          <div class="chat-input-row">
            <input type="text" class="chat-input" id="qa-input" placeholder="Ask a question..." aria-label="Ask a question" maxlength="300" />
            <button class="btn btn-primary chat-send-btn" id="qa-send">Ask</button>
          </div>
        </div>
        <!-- POLL -->
        <div class="poll-card" id="poll-section" aria-label="Live poll">
          <div class="poll-question" id="poll-question">${esc(DEMO_POLL.question)}</div>
          <div class="poll-options" id="poll-options"></div>
          <div id="poll-total" class="text-xs text-muted" style="margin-top:var(--space-3)"></div>
        </div>
      </div>
    </div>
  `;

  // Render chat messages
  function renderChatMessages() {
    const chatEl = document.getElementById('chat-messages');
    if (!chatEl) return;
    chatEl.innerHTML = '';
    chatMessages.forEach(m => {
      const div = document.createElement('div');
      div.className = 'chat-msg' + (m.own ? ' own' : '') + (m.pinned ? ' pinned' : '');
      const nameSpan = document.createElement('div');
      nameSpan.className = 'chat-msg-name';
      nameSpan.textContent = m.name + ' · ' + m.time;
      const textSpan = document.createElement('div');
      textSpan.className = 'chat-msg-text';
      textSpan.textContent = m.text;
      div.appendChild(nameSpan); div.appendChild(textSpan);
      chatEl.appendChild(div);
    });
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  renderChatMessages();

  // Chat tabs
  root.querySelectorAll('.chat-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      root.querySelectorAll('.chat-tab-btn').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected','false'); });
      btn.classList.add('active'); btn.setAttribute('aria-selected','true');
      ['chat','prayer','qa'].forEach(t => {
        const p = document.getElementById('chat-panel-' + t);
        if (p) p.style.display = t === btn.dataset.tab ? 'flex' : 'none';
      });
    });
  });

  // Send chat
  function sendChatMessage(inputId, panelId, name) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    const now = new Date();
    const time = now.getHours() + ':' + String(now.getMinutes()).padStart(2,'0');
    if (panelId === 'chat-messages') {
      chatMessages.push({ name: name || 'You', text, time, own: true });
      renderChatMessages();
    } else {
      const msgEl = document.getElementById(panelId);
      if (msgEl) {
        const div = document.createElement('div');
        div.className = 'chat-msg own';
        const nameDiv = document.createElement('div'); nameDiv.className = 'chat-msg-name'; nameDiv.textContent = 'You · ' + time;
        const textDiv = document.createElement('div'); textDiv.className = 'chat-msg-text'; textDiv.textContent = text;
        div.appendChild(nameDiv); div.appendChild(textDiv);
        msgEl.appendChild(div);
        msgEl.scrollTop = msgEl.scrollHeight;
      }
    }
    input.value = '';
  }

  const chatInput = document.getElementById('chat-input');
  const chatSend = document.getElementById('chat-send');
  if (chatInput) chatInput.addEventListener('keydown', e => { if (e.key === 'Enter') sendChatMessage('chat-input', 'chat-messages'); });
  if (chatSend) chatSend.addEventListener('click', () => sendChatMessage('chat-input', 'chat-messages'));
  const prayerSend = document.getElementById('prayer-send');
  if (prayerSend) prayerSend.addEventListener('click', () => sendChatMessage('prayer-input', 'prayer-msgs'));
  const qaSend = document.getElementById('qa-send');
  if (qaSend) qaSend.addEventListener('click', () => sendChatMessage('qa-input', 'qa-msgs'));
  ['prayer-input','qa-input'].forEach(id => {
    const inp = document.getElementById(id);
    if (inp) inp.addEventListener('keydown', e => { if (e.key === 'Enter') { if (id==='prayer-input') sendChatMessage('prayer-input','prayer-msgs'); else sendChatMessage('qa-input','qa-msgs'); } });
  });

  // Reactions
  root.querySelectorAll('.reaction-btn').forEach(btn => {
    btn.addEventListener('click', () => { showToast(btn.textContent + ' reaction sent!', 'success', 1500); });
  });

  // Poll
  function renderPoll() {
    const optionsEl = document.getElementById('poll-options');
    const totalEl = document.getElementById('poll-total');
    if (!optionsEl) return;
    optionsEl.innerHTML = '';
    const total = pollData.options.reduce((s,o) => s+o.votes, 0);
    pollData.options.forEach((opt, i) => {
      const pct = total > 0 ? Math.round(opt.votes/total*100) : 0;
      const div = document.createElement('div');
      div.className = 'poll-option';
      div.innerHTML = `
        <div class="poll-option-bar" style="width:${pct}%"></div>
        <button class="poll-option-btn" ${pollVoted ? 'disabled' : ''} data-idx="${i}" aria-label="${esc(opt.text)}: ${pct}%">
          <span>${esc(opt.text)}</span>
          ${pollVoted ? `<span>${pct}%</span>` : ''}
        </button>`;
      optionsEl.appendChild(div);
    });
    if (totalEl) totalEl.textContent = total + ' votes' + (pollVoted ? '' : ' — tap to vote');
    if (!pollVoted) {
      optionsEl.querySelectorAll('.poll-option-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          if (pollVoted) return;
          const idx = parseInt(btn.dataset.idx);
          pollData.options[idx].votes++;
          pollVoted = true;
          renderPoll();
          showToast('Vote recorded!', 'success');
        });
      });
    }
  }
  renderPoll();

  // Captions
  const captionToggle = document.getElementById('caption-toggle');
  if (captionToggle) {
    captionToggle.addEventListener('click', () => {
      captionsOn = !captionsOn;
      captionToggle.setAttribute('aria-pressed', String(captionsOn));
      captionToggle.textContent = captionsOn ? 'CC On' : 'CC Captions';
      const bar = document.getElementById('captions-bar');
      if (bar) {
        bar.style.display = captionsOn ? 'block' : 'none';
        if (captionsOn) {
          captionIndex = 0;
          bar.textContent = DEMO_CAPTIONS[captionIndex];
          captionInterval = setInterval(() => {
            captionIndex = (captionIndex + 1) % DEMO_CAPTIONS.length;
            bar.textContent = DEMO_CAPTIONS[captionIndex];
          }, 4000);
        } else {
          if (captionInterval) { clearInterval(captionInterval); captionInterval = null; }
        }
      }
    });
  }

  // Theater mode
  const theaterBtn = document.getElementById('theater-btn');
  if (theaterBtn) {
    let theaterActive = false;
    theaterBtn.addEventListener('click', () => {
      theaterActive = !theaterActive;
      const watchLayout = root.querySelector('.watch-layout');
      if (watchLayout) watchLayout.style.gridTemplateColumns = theaterActive ? '1fr' : '1fr 360px';
      const sidebar = root.querySelector('.watch-sidebar');
      if (sidebar) sidebar.style.display = theaterActive ? 'none' : '';
      theaterBtn.textContent = theaterActive ? '⛶ Exit Theater' : '⛶ Theater';
    });
  }

  // Share panel
  const shareWatchBtn = document.getElementById('share-watch-btn');
  if (shareWatchBtn) {
    shareWatchBtn.addEventListener('click', () => {
      const panel = document.getElementById('share-panel');
      if (panel) panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    });
  }

  // Follow
  if (church) {
    const followWatchBtn = document.getElementById('follow-watch-btn');
    if (followWatchBtn) {
      followWatchBtn.addEventListener('click', () => {
        const idx = AppState.followed.indexOf(church.slug);
        if (idx === -1) { AppState.followed.push(church.slug); followWatchBtn.textContent = '✓ Following'; followWatchBtn.setAttribute('aria-pressed','true'); showToast('Following '+church.name,'success'); }
        else { AppState.followed.splice(idx,1); followWatchBtn.textContent = 'Follow'; followWatchBtn.setAttribute('aria-pressed','false'); showToast('Unfollowed','info'); }
        saveState();
      });
    }
  }

  // Quality selector notice
  const qualitySelect = document.getElementById('quality-select');
  if (qualitySelect) qualitySelect.addEventListener('change', () => showToast('Quality set to ' + qualitySelect.options[qualitySelect.selectedIndex].text + ' (Demo)', 'info'));

  // Language notice
  const langSelect = document.getElementById('lang-select');
  if (langSelect) langSelect.addEventListener('change', () => {
    if (langSelect.value !== 'en') showToast('Interpretation channel selected (Demo — real channel needs backend)', 'info', 4000);
  });

  // Auto-scroll chat simulation
  let chatAutoInterval = null;
  if (isLive) {
    const extraMessages = [
      { name:'Pastor Timothy', text:'Amen! God is moving in this service!' },
      { name:'Sister Patricia', text:'I receive this word by faith!' },
      { name:'Youth Leader', text:'Our young people are watching from Kenya 🇰🇪' },
      { name:'Deacon James', text:'Share this stream with your family!' }
    ];
    let extraIdx = 0;
    chatAutoInterval = setInterval(() => {
      if (extraIdx < extraMessages.length) {
        const now = new Date();
        const time = now.getHours() + ':' + String(now.getMinutes()).padStart(2,'0');
        chatMessages.push({ ...extraMessages[extraIdx], time });
        renderChatMessages();
        extraIdx++;
      }
    }, 8000);
  }

  // Cleanup
  window.addEventListener('routeLeave', () => {
    if (captionInterval) clearInterval(captionInterval);
    if (chatAutoInterval) clearInterval(chatAutoInterval);
  }, { once: true });

  // Share buttons
  const shareId = sermon ? sermon.id : id;
  const shareTitle = sermon ? sermon.title : 'Live Service';
  const shareUrl = 'https://altarstream.example.com/#/watch/' + shareId;
  root.querySelectorAll('.share-btn[data-share]').forEach(btn => {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.share;
      if (kind === 'whatsapp') window.open('https://wa.me/?text=' + encodeURIComponent(shareUrl), '_blank', 'noopener,noreferrer');
      else if (kind === 'facebook') window.open('https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(shareUrl), '_blank', 'noopener,noreferrer');
      else if (kind === 'twitter') window.open('https://twitter.com/intent/tweet?url=' + encodeURIComponent(shareUrl) + '&text=' + encodeURIComponent(shareTitle + ' — Watch on AltarStream'), '_blank', 'noopener,noreferrer');
      else if (kind === 'email') window.location.href = 'mailto:?subject=' + encodeURIComponent(shareTitle) + '&body=' + encodeURIComponent('Join me watching this service: ' + shareUrl);
      else if (kind === 'copy') copyToClipboard(shareUrl);
    });
  });
}

function renderPlayerArea(sermon, church, broadcastDest, isLive) {
  if (!isLive && !broadcastDest && !sermon) {
    return `<div class="player-fallback" style="min-height:360px"><div class="badge badge-upcoming">Coming Soon</div><p>This broadcast hasn't started yet.</p></div>`;
  }
  if (broadcastDest) {
    if (broadcastDest.includes('youtube.com/embed') || broadcastDest.includes('youtu.be')) {
      return `<iframe src="${esc(broadcastDest)}" allow="autoplay; encrypted-media" allowfullscreen title="Live stream"></iframe>`;
    }
    if (broadcastDest.includes('player.vimeo.com') || broadcastDest.includes('vimeo.com/video')) {
      return `<iframe src="${esc(broadcastDest)}" allow="autoplay; fullscreen" allowfullscreen title="Live stream"></iframe>`;
    }
    if (broadcastDest.endsWith('.m3u8')) {
      return `<div class="player-fallback" style="min-height:360px"><p>HLS stream loaded (HLS.js needed in production)</p><p class="text-sm text-muted">${esc(broadcastDest)}</p></div>`;
    }
  }
  // Demo video player mockup
  return `<div class="player-fallback" style="min-height:360px;flex-direction:column;gap:var(--space-4)">
    <div class="badge badge-${isLive?'live':'demo'}">${isLive?'LIVE':'DEMO'}</div>
    <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="rgba(201,168,76,.5)" stroke-width="1.5" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
    ${sermon ? `<div style="text-align:center"><p style="font-weight:600">${esc(sermon.title)}</p><p class="text-sm text-muted">${esc(sermon.speaker)}</p></div>` : '<p>Live broadcast demo</p>'}
    <p class="text-sm text-muted">Set a stream destination in your Dashboard to embed a live YouTube, Vimeo or HLS stream.</p>
  </div>`;
}

/* ── SECTION 10: EVENTS PAGE ──────────────────────────────── */
function renderEvents(root) {
  let viewMode = 'list';
  root.innerHTML = `
    <div class="discover-header">
      <div class="container">
        <div class="flex-between flex-wrap gap-4" style="margin-bottom:var(--space-5)">
          <div>
            <h1 class="discover-title">Events Calendar</h1>
            <p style="color:var(--text-secondary)">Find worship services, conferences, prayer meetings and more.</p>
          </div>
          <div style="display:flex;gap:var(--space-3)">
            <button class="btn btn-secondary btn-sm" id="list-view-btn" aria-pressed="true">List View</button>
            <button class="btn btn-ghost btn-sm" id="cal-view-btn" aria-pressed="false">Calendar View</button>
          </div>
        </div>
        <div class="filter-tabs" role="group" aria-label="Filter events by type">
          <button class="filter-tab active" data-filter="all">All Events</button>
          <button class="filter-tab" data-filter="worship">Worship</button>
          <button class="filter-tab" data-filter="conference">Conference</button>
          <button class="filter-tab" data-filter="bible-study">Bible Study</button>
          <button class="filter-tab" data-filter="prayer">Prayer</button>
          <button class="filter-tab" data-filter="youth">Youth</button>
        </div>
      </div>
    </div>
    <div class="container section-sm" id="events-container"></div>
  `;

  let currentFilter = 'all';

  function renderEventsList() {
    const container = document.getElementById('events-container');
    if (!container) return;
    let events = currentFilter === 'all' ? DEMO_EVENTS : DEMO_EVENTS.filter(e => e.type === currentFilter);
    if (events.length === 0) { container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><h3>No events found</h3><p>Try a different filter.</p></div>'; return; }
    container.innerHTML = '';
    const grid = document.createElement('div');
    grid.className = 'events-grid';
    events.forEach(ev => {
      const dateObj = new Date(ev.date);
      const item = document.createElement('div');
      item.className = 'event-card';
      item.innerHTML = `
        <div class="event-date-block">
          <div class="event-date-day">${dateObj.getDate()}</div>
          <div class="event-date-mon">${dateObj.toLocaleDateString('en',{month:'short'})}</div>
        </div>
        <div class="event-info">
          <h3>${esc(ev.title)}</h3>
          <p>${esc(ev.desc)}</p>
          <div class="event-meta">
            <span class="event-meta-item">${icon('calendar')} ${esc(ev.time)} ${esc(ev.timezone)}</span>
            <span class="event-meta-item">${icon('location')} ${esc(ev.churchName)}</span>
            ${ev.virtual ? '<span class="event-meta-item">🌐 Online</span>' : ''}
            ${ev.inPerson ? '<span class="event-meta-item">📍 In Person</span>' : ''}
          </div>
          <div style="margin-top:var(--space-4);display:flex;gap:var(--space-2);flex-wrap:wrap">
            <button class="btn btn-sm btn-primary" data-ev-id="${esc(ev.id)}">Add to Calendar (.ics)</button>
            <button class="btn btn-sm btn-ghost" data-remind-id="${esc(ev.id)}">Set Reminder</button>
            <a href="#/church/${esc(ev.churchSlug)}" class="btn btn-sm btn-secondary">View Church</a>
          </div>
        </div>`;
      grid.appendChild(item);
    });
    container.appendChild(grid);

    // ICS downloads
    container.querySelectorAll('[data-ev-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ev = DEMO_EVENTS.find(e => e.id === btn.dataset.evId);
        if (ev) generateICS(ev);
      });
    });
    // Reminders
    container.querySelectorAll('[data-remind-id]').forEach(btn => {
      btn.addEventListener('click', () => setReminderForEvent(btn.dataset.remindId));
    });
  }

  root.querySelectorAll('.filter-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      root.querySelectorAll('.filter-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active'); currentFilter = tab.dataset.filter; renderEventsList();
    });
  });
  const listBtn = document.getElementById('list-view-btn');
  const calBtn = document.getElementById('cal-view-btn');
  if (listBtn) listBtn.addEventListener('click', () => { viewMode = 'list'; listBtn.setAttribute('aria-pressed','true'); calBtn.setAttribute('aria-pressed','false'); renderEventsList(); });
  if (calBtn) calBtn.addEventListener('click', () => { viewMode = 'cal'; calBtn.setAttribute('aria-pressed','true'); listBtn.setAttribute('aria-pressed','false'); renderCalendarView(); });

  function renderCalendarView() {
    const container = document.getElementById('events-container');
    if (!container) return;
    const now = new Date(2026, 10); // Nov 2026
    const daysInMonth = new Date(2026, 11, 0).getDate();
    const firstDay = new Date(2026, 10, 1).getDay();
    let html = `<div class="panel-card"><div class="panel-card-title" style="display:flex;justify-content:space-between">December 2026 <span class="badge badge-demo">Demo Calendar</span></div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-bottom:var(--space-4)">
        ${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<div style="text-align:center;font-size:.72rem;font-weight:700;color:var(--text-muted);padding:var(--space-2)">${esc(d)}</div>`).join('')}
        ${Array(firstDay).fill('<div></div>').join('')}
        ${Array.from({length:daysInMonth},(_,i) => {
          const day = i+1;
          const dateStr = `2026-12-${String(day).padStart(2,'0')}`;
          const hasEvent = DEMO_EVENTS.some(e => e.date === dateStr);
          return `<div style="text-align:center;padding:var(--space-2);border-radius:var(--radius-sm);background:${hasEvent?'rgba(201,168,76,.15)':'transparent'};cursor:${hasEvent?'pointer':'default'};border:${hasEvent?'1px solid var(--gold-dark)':'1px solid transparent'};font-size:.85rem;font-weight:${hasEvent?'700':'400'};color:${hasEvent?'var(--gold)':'var(--text-secondary)'}">
            ${day}${hasEvent?'<div style="width:4px;height:4px;border-radius:50%;background:var(--gold);margin:2px auto 0"></div>':''}
          </div>`;
        }).join('')}
      </div>
      <div>
        <h3 style="font-size:.85rem;color:var(--text-muted);margin-bottom:var(--space-4);text-transform:uppercase;letter-spacing:.08em">Events This Month</h3>
        ${DEMO_EVENTS.map(ev => `<div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-3) 0;border-bottom:1px solid var(--border)">
          <span style="font-size:.8rem;color:var(--gold);font-weight:700;min-width:48px">${ev.date.split('-')[2]} ${new Date(ev.date).toLocaleDateString('en',{month:'short'})}</span>
          <span style="flex:1;font-size:.85rem">${esc(ev.title)}</span>
          <button class="btn btn-sm btn-ghost" data-ev-id="${esc(ev.id)}">+ Cal</button>
        </div>`).join('')}
      </div>
    </div>`;
    container.innerHTML = html;
    container.querySelectorAll('[data-ev-id]').forEach(btn => {
      btn.addEventListener('click', () => { const ev = DEMO_EVENTS.find(e => e.id === btn.dataset.evId); if (ev) generateICS(ev); });
    });
  }

  renderEventsList();
}

/* ── SECTION 11: PRICING PAGE ─────────────────────────────── */
function renderPricing(root) {
  root.innerHTML = `
    <div class="discover-header">
      <div class="container">
        <div class="section-header" style="margin-bottom:0">
          <span class="section-label">Transparent Pricing</span>
          <h1 class="section-title">Plans for Every Church</h1>
          <p class="section-desc">Start free. Upgrade only when you need more. No hidden fees, no watermarks on the free plan.</p>
        </div>
      </div>
    </div>
    <div class="container section">
      <div class="pricing-grid">
        <!-- FREE -->
        <div class="pricing-card">
          <div class="pricing-plan">Free</div>
          <div class="pricing-price">$0<sub>/month</sub></div>
          <p class="pricing-desc">Everything a small church needs to get started broadcasting online.</p>
          <ul class="pricing-features">
            ${[
              [true,'1 church channel'],
              [true,'Up to 2 camera sources in Studio'],
              [true,'10GB recording storage'],
              [true,'HD streaming (720p)'],
              [true,'Live chat and reactions'],
              [true,'Bible verse &amp; lyrics overlays'],
              [true,'3 scheduled broadcasts'],
              [true,'3 team members'],
              [true,'Public church channel page'],
              [true,'Basic analytics'],
              [false,'Multi-camera beyond 2 sources'],
              [false,'Priority support'],
              [false,'Custom branding / domain'],
            ].map(([y,f]) => `<li class="pricing-feat"><span class="pricing-feat-icon ${y?'yes':'no'}" aria-hidden="true">${icon(y?'check':'x')}</span><span>${f}</span></li>`).join('')}
          </ul>
          <a href="#/dashboard" class="btn btn-secondary" style="width:100%">Get Started Free</a>
        </div>
        <!-- CHURCH -->
        <div class="pricing-card featured">
          <div class="pricing-badge">Most Popular</div>
          <div class="pricing-plan">Church</div>
          <div class="pricing-price"><sup>$</sup>29<sub>/month</sub></div>
          <p class="pricing-desc">For growing churches with active broadcast ministries and multiple services per week.</p>
          <ul class="pricing-features">
            ${[
              [true,'Everything in Free'],
              [true,'Up to 6 camera sources'],
              [true,'100GB recording storage'],
              [true,'Full HD streaming (1080p)'],
              [true,'Unlimited scheduled broadcasts'],
              [true,'10 team members with roles'],
              [true,'Advanced analytics'],
              [true,'Giving and donation tools'],
              [true,'Waiting room &amp; private broadcasts'],
              [true,'Priority chat support'],
              [true,'Multi-language interpretation (demo)'],
              [false,'Unlimited team members'],
              [false,'Dedicated account manager'],
            ].map(([y,f]) => `<li class="pricing-feat"><span class="pricing-feat-icon ${y?'yes':'no'}" aria-hidden="true">${icon(y?'check':'x')}</span><span>${f}</span></li>`).join('')}
          </ul>
          <a href="#/dashboard" class="btn btn-primary" style="width:100%">Start 14-Day Free Trial</a>
        </div>
        <!-- MINISTRY -->
        <div class="pricing-card">
          <div class="pricing-plan">Ministry</div>
          <div class="pricing-price"><sup>$</sup>99<sub>/month</sub></div>
          <p class="pricing-desc">For large ministries, multi-campus churches and international broadcasting organisations.</p>
          <ul class="pricing-features">
            ${[
              [true,'Everything in Church'],
              [true,'Unlimited camera sources'],
              [true,'1TB recording storage'],
              [true,'4K streaming (where supported)'],
              [true,'Unlimited team members &amp; roles'],
              [true,'White-label &amp; custom domain'],
              [true,'Dedicated account manager'],
              [true,'Livestream to multiple destinations'],
              [true,'Advanced moderation &amp; waiting rooms'],
              [true,'Church network (multiple campuses)'],
              [true,'API access for integrations'],
              [true,'SLA uptime guarantee'],
              [true,'Phone and email support'],
            ].map(([y,f]) => `<li class="pricing-feat"><span class="pricing-feat-icon ${y?'yes':'no'}" aria-hidden="true">${icon(y?'check':'x')}</span><span>${f}</span></li>`).join('')}
          </ul>
          <a href="#/dashboard" class="btn btn-secondary" style="width:100%">Contact Sales</a>
        </div>
      </div>
      <!-- COMPARISON TABLE -->
      <div class="panel-card" style="margin-top:var(--space-12)">
        <div class="panel-card-title">Feature Comparison</div>
        <div class="table-wrap">
          <table aria-label="Pricing feature comparison">
            <thead>
              <tr>
                <th>Feature</th>
                <th>Free</th>
                <th>Church ($29/mo)</th>
                <th>Ministry ($99/mo)</th>
              </tr>
            </thead>
            <tbody>
              ${[
                ['Camera sources','2','6','Unlimited'],
                ['Storage','10 GB','100 GB','1 TB'],
                ['Streaming quality','720p','1080p','4K'],
                ['Team members','3','10','Unlimited'],
                ['Analytics','Basic','Advanced','Advanced + API'],
                ['Scheduled broadcasts','3','Unlimited','Unlimited'],
                ['Giving tools','—','✓','✓'],
                ['Waiting rooms','—','✓','✓'],
                ['Custom branding','—','—','✓'],
                ['Multi-campus','—','—','✓'],
                ['API access','—','—','✓'],
                ['Support','Community','Priority chat','Dedicated + SLA'],
              ].map(([f,fr,ch,mn]) => `<tr><td><strong>${esc(f)}</strong></td><td>${esc(fr)}</td><td>${esc(ch)}</td><td>${esc(mn)}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="text-center" style="margin-top:var(--space-8)">
        <p class="text-muted text-sm">Prices in USD. Local currency billing available in production. All plans include AltarStream Studio, public church channel and support for free tier terms. This is a demo platform — no real payments are processed.</p>
      </div>
    </div>
  `;
  const recBtn = document.getElementById('overview-recordings-btn');
  if (recBtn) {
    recBtn.addEventListener('click', () => {
      const sideBtn = document.querySelector('.sidebar-nav button[data-section="recordings"]');
      if (sideBtn) sideBtn.click();
    });
  }
}

/* ── SECTION 12: ABOUT / ACCESSIBILITY / PRIVACY ──────────── */
function renderAbout(root) {
  root.innerHTML = `<div class="prose-page">
    <h1>About AltarStream</h1>
    <p><strong>AltarStream</strong> is a global Christian streaming and church-production platform built on a simple belief: every church, regardless of size, budget, technical expertise or location, deserves a professional online presence.</p>
    <h2>Our Mission</h2>
    <p>To empower churches, ministries and Christian organisations around the world to share the Gospel, broadcast their services, connect with their congregations and reach people beyond their physical buildings through accessible, reliable and professional streaming technology.</p>
    <h2>Who We Serve</h2>
    <p>From a small village congregation in rural Kenya broadcasting their Sunday service on a smartphone, to a 40,000-member city church running multi-camera HD broadcasts to audiences across five continents — AltarStream is built for all of them.</p>
    <h2>What Makes AltarStream Different</h2>
    <ul>
      <li><strong>Purpose-built for the Church</strong> — Every feature is designed with ministry in mind. Bible verses, worship lyrics, prayer requests and giving are built-in, not bolted on.</li>
      <li><strong>Free to start</strong> — Basic broadcasting is genuinely free. We believe no church should be excluded because of budget.</li>
      <li><strong>One integrated system</strong> — Stream production, graphics, audio, presentation and congregation interaction in one browser tab.</li>
      <li><strong>SmartSync™</strong> — One button triggers coordinated actions across cameras, overlays, projectors and stage monitors simultaneously.</li>
    </ul>
    <h2>Demo Platform Notice</h2>
    <p>This website is a <strong>demonstration</strong> of the AltarStream concept. It shows what the full platform would look like with a real backend, streaming infrastructure and payment processing. Features marked "Demo Mode" explain what a production deployment would connect to.</p>
    <h2>Contact</h2>
    <p>For more information about AltarStream, please contact us at <strong>hello@altarstream.example.com</strong> (demo address).</p>
  </div>`;
}

function renderAccessibility(root) {
  root.innerHTML = `<div class="prose-page">
    <h1>Accessibility Statement</h1>
    <p>AltarStream is committed to ensuring digital accessibility for people with disabilities. We continually improve the user experience for everyone and apply relevant accessibility standards.</p>
    <h2>Conformance Status</h2>
    <p>AltarStream aims to conform to <strong>WCAG 2.1 Level AA</strong>. The following measures have been taken:</p>
    <ul>
      <li><strong>Keyboard navigation:</strong> All interactive elements are reachable and operable by keyboard. Focus styles are clearly visible at all times.</li>
      <li><strong>Screen reader support:</strong> Semantic HTML landmarks, ARIA roles, labels and live regions are used throughout. Dynamic content updates are announced appropriately.</li>
      <li><strong>Colour contrast:</strong> All text meets WCAG 2.1 AA contrast ratios (4.5:1 for normal text, 3:1 for large text) in both dark and light themes.</li>
      <li><strong>Captions:</strong> Sample captions are provided on the Watch page. In production, real-time captions would be provided via a transcription service.</li>
      <li><strong>Skip navigation:</strong> A skip-to-content link appears at the top of every page for keyboard users.</li>
      <li><strong>Reduced motion:</strong> Animations are disabled or reduced for users who prefer reduced motion via their operating system settings.</li>
      <li><strong>Responsive design:</strong> Content reflows cleanly from 320px to 4K without horizontal scrolling or loss of information.</li>
      <li><strong>Form labels:</strong> All form inputs have associated labels. Error messages are descriptive and linked to relevant fields.</li>
      <li><strong>No time limits:</strong> Session-based interactions do not impose inaccessible time limits.</li>
      <li><strong>Language interpretation:</strong> Multiple language channels are provided (demo) for non-English speakers.</li>
    </ul>
    <h2>Known Limitations</h2>
    <ul>
      <li>The Studio production interface is complex and may require additional familiarisation for screen reader users. A simplified audio-only mode is planned for a future release.</li>
      <li>Live captions in this demo are pre-recorded samples; real-time captions from a transcription service would be provided in a production environment.</li>
    </ul>
    <h2>Feedback</h2>
    <p>We welcome feedback on the accessibility of AltarStream. If you experience any barriers, please contact us at <strong>accessibility@altarstream.example.com</strong> (demo address).</p>
  </div>`;
}

function renderPrivacy(root) {
  root.innerHTML = `<div class="prose-page">
    <h1>Privacy &amp; Terms</h1>
    <p class="badge badge-demo" style="display:inline-block;margin-bottom:var(--space-5)">Draft — Demo Platform</p>
    <h2>Privacy Policy</h2>
    <p>This is a demonstration platform. No personal data is collected, transmitted or stored on any server. All data entered into this demo (such as church names, settings and preferences) is stored only in your browser's localStorage and IndexedDB and never leaves your device.</p>
    <h2>Cookies</h2>
    <p>This demo does not use cookies. Theme preferences and other settings are stored in localStorage only.</p>
    <h2>In a Production Deployment</h2>
    <p>A fully deployed AltarStream platform would collect and process the following data:</p>
    <ul>
      <li>Church account information (name, email, location, payment details)</li>
      <li>Broadcast metadata (title, schedule, viewer counts)</li>
      <li>Viewer interaction data (chat messages, reactions, prayer requests)</li>
      <li>Analytics data (viewership, watch time, engagement rates)</li>
    </ul>
    <p>All data would be processed in accordance with GDPR, CCPA and applicable local data protection laws. Full privacy documentation would be provided before any personal data is collected.</p>
    <h2>Terms of Service</h2>
    <p>Use of this demonstration platform is provided for evaluation purposes only. No warranty is given regarding uptime, data retention or fitness for any particular purpose.</p>
    <h2>Content Policy</h2>
    <p>The AltarStream platform is designed exclusively for Christian church ministry. Content must comply with applicable law, respect copyright and not contain material that is harmful, deceptive or inconsistent with the platform's ministry purpose.</p>
    <h2>Contact</h2>
    <p>For questions about privacy or terms, contact <strong>legal@altarstream.example.com</strong> (demo address).</p>
  </div>`;
}

/* ── SECTION 13: DASHBOARD ────────────────────────────────── */
function renderDashboard(root) {
  if (!AppState.dashAuthed) {
    renderSignIn(root);
    return;
  }
  renderDashboardLayout(root);
}

function renderSignIn(root) {
  root.innerHTML = `
    <div class="signin-wrap">
      <div class="signin-card">
        <div class="signin-logo">
          <svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">
            <rect width="60" height="60" rx="12" fill="var(--bg-secondary)"/>
            <path d="M30 8 L44 26 L37 26 L37 46 L23 46 L23 26 L16 26 Z" fill="var(--gold)"/>
            <circle cx="30" cy="14" r="4" fill="var(--gold-light)"/>
          </svg>
        </div>
        <h1 class="signin-title">Church Dashboard</h1>
        <p class="signin-desc">Sign in to manage your church channel, schedule broadcasts, and access AltarStream Studio.</p>
        <div class="signin-demo-note">
          <strong class="badge badge-demo" style="margin-bottom:var(--space-2);display:inline-block">Demo Mode</strong><br>
          This is a demonstration. Enter any email and password to continue — no real authentication is performed. A production deployment would use a secure authentication provider.
        </div>
        <form class="signin-form" id="signin-form" novalidate>
          <div class="form-group">
            <label class="form-label" for="signin-email">Email Address</label>
            <input type="email" id="signin-email" class="form-input" placeholder="pastor@yourchurch.com" autocomplete="email" aria-required="true" />
          </div>
          <div class="form-group">
            <label class="form-label" for="signin-pass">Password</label>
            <input type="password" id="signin-pass" class="form-input" placeholder="••••••••" autocomplete="current-password" aria-required="true" />
          </div>
          <div id="signin-error" role="alert" style="display:none;color:var(--accent-red);font-size:.85rem;margin-bottom:var(--space-4)"></div>
          <button type="submit" class="btn btn-primary" style="width:100%" id="signin-btn">Sign In to Dashboard</button>
        </form>
        <p class="text-sm text-muted" style="margin-top:var(--space-5);text-align:center">Don't have an account? <a href="#/pricing">View pricing</a></p>
      </div>
    </div>
  `;
  const form = document.getElementById('signin-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('signin-email').value.trim();
      const pass = document.getElementById('signin-pass').value;
      const errEl = document.getElementById('signin-error');
      if (!email || !pass) {
        if (errEl) { errEl.textContent = 'Please enter your email and password.'; errEl.style.display = 'block'; }
        return;
      }
      // Demo: any credentials work
      AppState.dashAuthed = true;
      saveState();
      showToast('Signed in (Demo Mode)', 'success');
      renderDashboardLayout(root);
    });
  }
}

function renderDashboardLayout(root) {
  root.innerHTML = `
    <div class="dashboard-layout">
      <nav class="dashboard-sidebar" aria-label="Dashboard navigation">
        <div class="sidebar-section">
          <div class="sidebar-label">Church Dashboard</div>
          <ul class="sidebar-nav" role="list">
            <li class="${AppState.dashSection==='overview'?'active':''}"><button data-section="overview">${icon('home')} Overview</button></li>
            <li class="${AppState.dashSection==='profile'?'active':''}"><button data-section="profile">${icon('edit')} Channel Profile</button></li>
            <li class="${AppState.dashSection==='schedule'?'active':''}"><button data-section="schedule">${icon('calendar')} Schedule</button></li>
            <li class="${AppState.dashSection==='recordings'?'active':''}"><button data-section="recordings">${icon('film')} Recordings</button></li>
            <li class="${AppState.dashSection==='analytics'?'active':''}"><button data-section="analytics">${icon('bar')} Analytics</button></li>
          </ul>
        </div>
        <div class="sidebar-section">
          <div class="sidebar-label">Management</div>
          <ul class="sidebar-nav" role="list">
            <li class="${AppState.dashSection==='team'?'active':''}"><button data-section="team">${icon('users')} Team &amp; Roles</button></li>
            <li class="${AppState.dashSection==='moderation'?'active':''}"><button data-section="moderation">${icon('shield')} Moderation</button></li>
            <li class="${AppState.dashSection==='giving'?'active':''}"><button data-section="giving">${icon('dollar')} Giving Settings</button></li>
            <li class="${AppState.dashSection==='storage'?'active':''}"><button data-section="storage">${icon('database')} Storage</button></li>
            <li class="${AppState.dashSection==='stream-dest'?'active':''}"><button data-section="stream-dest">${icon('tv')} Stream Destination</button></li>
            <li class="${AppState.dashSection==='security'?'active':''}"><button data-section="security">${icon('shield')} Security</button></li>
          </ul>
        </div>
        <div class="sidebar-demo-badge">
          <span class="badge badge-demo">Demo Mode</span>
          <p>Signed in as demo church. No real data is stored on a server. All changes are saved in your browser only.</p>
        </div>
        <div style="padding:var(--space-4) var(--space-5)">
          <button class="btn btn-ghost btn-sm" id="signout-btn" style="width:100%">Sign Out</button>
        </div>
      </nav>
      <main class="dashboard-main" aria-label="Dashboard content">
        <div class="dashboard-content" id="dash-content"></div>
      </main>
    </div>
  `;

  function showSection(section) {
    AppState.dashSection = section;
    root.querySelectorAll('.sidebar-nav li').forEach(li => li.classList.remove('active'));
    const activeBtn = root.querySelector(`.sidebar-nav button[data-section="${section}"]`);
    if (activeBtn && activeBtn.parentElement) activeBtn.parentElement.classList.add('active');
    const content = document.getElementById('dash-content');
    if (!content) return;
    const renderers = {
      overview: renderDashOverview,
      profile: renderDashProfile,
      schedule: renderDashSchedule,
      recordings: renderDashRecordings,
      analytics: renderDashAnalytics,
      team: renderDashTeam,
      moderation: renderDashModeration,
      giving: renderDashGiving,
      storage: renderDashStorage,
      'stream-dest': renderDashStreamDest,
      security: renderDashSecurity
    };
    if (renderers[section]) renderers[section](content);
  }

  root.querySelectorAll('.sidebar-nav button[data-section]').forEach(btn => {
    btn.addEventListener('click', () => showSection(btn.dataset.section));
  });
  const signOutBtn = document.getElementById('signout-btn');
  if (signOutBtn) signOutBtn.addEventListener('click', () => {
    AppState.dashAuthed = false; saveState(); renderSignIn(root); showToast('Signed out','info');
  });
  showSection(AppState.dashSection);
}

function renderDashOverview(content) {
  content.innerHTML = `
    <div class="dash-header">
      <h1 class="dash-title">Overview</h1>
      <p class="dash-desc">Your church dashboard — manage broadcasts, track engagement, and reach your congregation.</p>
    </div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-label">Total Viewers This Month</div><div class="stat-value">12,840</div><div class="stat-change">↑ 23% from last month</div></div>
      <div class="stat-card"><div class="stat-label">Total Watch Time (hrs)</div><div class="stat-value">4,210</div><div class="stat-change">↑ 18% from last month</div></div>
      <div class="stat-card"><div class="stat-label">Followers</div><div class="stat-value">3,420</div><div class="stat-change">↑ 142 this month</div></div>
      <div class="stat-card"><div class="stat-label">Broadcasts This Month</div><div class="stat-value">8</div><div class="stat-change">↑ 2 more than last month</div></div>
    </div>
    <div class="grid-2">
      <div class="panel-card">
        <div class="panel-card-title">Recent Broadcasts</div>
        ${[
          {title:'Sunday Morning Service',date:'Nov 24',viewers:'1,240',status:'Published'},
          {title:'Wednesday Bible Study',date:'Nov 20',viewers:'412',status:'Published'},
          {title:'Youth Service',date:'Nov 17',viewers:'890',status:'Published'},
        ].map(b => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border)">
            <div><div style="font-size:.9rem;font-weight:500">${esc(b.title)}</div><div class="text-xs text-muted">${esc(b.date)} · ${esc(b.viewers)} viewers</div></div>
            <span class="badge badge-new">${esc(b.status)}</span>
          </div>`).join('')}
        <div style="margin-top:var(--space-4)"><button class="btn btn-secondary btn-sm" id="overview-recordings-btn">View All Recordings</button></div>
      </div>
      <div class="panel-card">
        <div class="panel-card-title">Upcoming Scheduled</div>
        ${AppState.schedules.slice(0,3).map(s => `
          <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-3) 0;border-bottom:1px solid var(--border)">
            <div><div style="font-size:.9rem;font-weight:500">${esc(s.title)}</div><div class="text-xs text-muted">${esc(s.date)} ${esc(s.time)} · ${esc(s.privacy)}</div></div>
            <span class="badge badge-upcoming">Scheduled</span>
          </div>`).join('')}
        <div style="margin-top:var(--space-4)"><a href="#/studio" class="btn btn-primary btn-sm">Open Studio</a></div>
      </div>
    </div>
  `;
  const recBtn = document.getElementById('overview-recordings-btn');
  if (recBtn) {
    recBtn.addEventListener('click', () => {
      const sideBtn = document.querySelector('.sidebar-nav button[data-section="recordings"]');
      if (sideBtn) sideBtn.click();
    });
  }
}

function renderDashProfile(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Channel Profile</h1><p class="dash-desc">Customise your church's public presence on AltarStream.</p></div>
    <div class="grid-2">
      <div>
        <div class="panel-card">
          <div class="panel-card-title">Church Information</div>
          <div class="form-group"><label class="form-label" for="p-name">Church Name</label><input type="text" id="p-name" value="Demo Community Church" /></div>
          <div class="form-group"><label class="form-label" for="p-desc">Description</label><textarea id="p-desc" rows="4">A warm, welcoming church serving our community and streaming to the world.</textarea></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label" for="p-city">City</label><input type="text" id="p-city" value="Your City" /></div>
            <div class="form-group"><label class="form-label" for="p-country">Country</label><input type="text" id="p-country" value="Your Country" /></div>
          </div>
          <div class="form-group"><label class="form-label" for="p-denom">Denomination</label><input type="text" id="p-denom" value="Non-denominational" /></div>
          <div class="form-group"><label class="form-label" for="p-email">Contact Email</label><input type="email" id="p-email" value="hello@yourchurch.com" /></div>
          <div class="form-group"><label class="form-label" for="p-website">Website URL</label><input type="url" id="p-website" placeholder="https://yourchurch.com" /></div>
          <button class="btn btn-primary" id="save-profile-btn">Save Changes</button>
        </div>
      </div>
      <div>
        <div class="panel-card">
          <div class="panel-card-title">Live Preview</div>
          <div class="channel-logo" style="background:#1a4a7a;margin-bottom:var(--space-4);width:80px;height:80px;font-size:1.5rem" role="presentation" id="preview-abbr">DCC</div>
          <div id="preview-name" style="font-family:var(--font-serif);font-size:1.4rem;font-weight:700;margin-bottom:var(--space-2)">Demo Community Church</div>
          <div id="preview-denom" style="color:var(--text-muted);font-size:.85rem;margin-bottom:var(--space-4)">Non-denominational</div>
          <div id="preview-desc" style="color:var(--text-secondary);font-size:.9rem;line-height:1.7">A warm, welcoming church serving our community and streaming to the world.</div>
        </div>
        <div class="panel-card">
          <div class="panel-card-title">Social Links</div>
          <div class="form-group"><label class="form-label" for="p-fb">Facebook Page URL</label><input type="url" id="p-fb" placeholder="https://facebook.com/yourchurch" /></div>
          <div class="form-group"><label class="form-label" for="p-yt">YouTube Channel URL</label><input type="url" id="p-yt" placeholder="https://youtube.com/@yourchurch" /></div>
          <div class="form-group"><label class="form-label" for="p-ig">Instagram Handle</label><input type="text" id="p-ig" placeholder="@yourchurch" /></div>
          <button class="btn btn-secondary" id="save-social-btn">Save Social Links</button>
        </div>
      </div>
    </div>
  `;
  // Live preview
  ['p-name','p-desc','p-denom'].forEach(id => {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.addEventListener('input', () => {
      const nameEl = document.getElementById('preview-name');
      const descEl = document.getElementById('preview-desc');
      const denomEl = document.getElementById('preview-denom');
      const abbrEl = document.getElementById('preview-abbr');
      if (id==='p-name' && nameEl) { nameEl.textContent = inp.value || 'Church Name'; if(abbrEl) abbrEl.textContent = inp.value.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,3); }
      if (id==='p-desc' && descEl) descEl.textContent = inp.value;
      if (id==='p-denom' && denomEl) denomEl.textContent = inp.value;
    });
  });
  const saveProfileBtn = document.getElementById('save-profile-btn');
  if (saveProfileBtn) saveProfileBtn.addEventListener('click', () => showToast('Profile saved (demo — stored in browser only)', 'success'));
  const saveSocialBtn = document.getElementById('save-social-btn');
  if (saveSocialBtn) saveSocialBtn.addEventListener('click', () => showToast('Social links saved', 'success'));
}

function renderDashSchedule(content) {
  function renderScheduleList() {
    const listEl = document.getElementById('schedule-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    if (AppState.schedules.length === 0) {
      listEl.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><h3>No broadcasts scheduled</h3><p>Create your first broadcast below.</p></div>';
      return;
    }
    AppState.schedules.forEach((s, i) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:var(--space-4) 0;border-bottom:1px solid var(--border);gap:var(--space-4);flex-wrap:wrap';
      row.innerHTML = `
        <div>
          <div style="font-weight:600">${esc(s.title)}</div>
          <div class="text-xs text-muted">${esc(s.date)} ${esc(s.time)} · <span class="badge badge-${s.privacy==='public'?'new':'demo'}">${esc(s.privacy)}</span> · ${esc(s.mode)}</div>
          <div class="text-sm text-muted" style="margin-top:4px">${esc(s.desc)}</div>
        </div>
        <div style="display:flex;gap:var(--space-2)">
          <button class="btn btn-sm btn-ghost edit-sched-btn" data-idx="${i}">Edit</button>
          <button class="btn btn-sm btn-danger delete-sched-btn" data-idx="${i}">Delete</button>
        </div>`;
      listEl.appendChild(row);
    });
    listEl.querySelectorAll('.delete-sched-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        AppState.schedules.splice(parseInt(btn.dataset.idx), 1);
        saveState(); renderScheduleList(); showToast('Broadcast deleted','info');
      });
    });
    listEl.querySelectorAll('.edit-sched-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const s = AppState.schedules[parseInt(btn.dataset.idx)];
        document.getElementById('new-title').value = s.title;
        document.getElementById('new-date').value = s.date;
        document.getElementById('new-time').value = s.time;
        document.getElementById('new-privacy').value = s.privacy;
        document.getElementById('new-mode').value = s.mode;
        document.getElementById('new-desc').value = s.desc;
        const saveBtn = document.getElementById('save-sched-btn');
        if (saveBtn) saveBtn.dataset.editIdx = btn.dataset.idx;
      });
    });
  }

  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Schedule Broadcasts</h1><p class="dash-desc">Create, edit and manage your upcoming broadcasts.</p></div>
    <div class="grid-2">
      <div class="panel-card">
        <div class="panel-card-title">Create / Edit Broadcast</div>
        <div class="form-group"><label class="form-label" for="new-title">Broadcast Title</label><input type="text" id="new-title" placeholder="Sunday Morning Service" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="new-date">Date</label><input type="date" id="new-date" /></div>
          <div class="form-group"><label class="form-label" for="new-time">Time</label><input type="time" id="new-time" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label" for="new-privacy">Privacy</label><select id="new-privacy"><option value="public">Public</option><option value="unlisted">Unlisted</option><option value="private">Private</option></select></div>
          <div class="form-group"><label class="form-label" for="new-mode">Mode</label><select id="new-mode"><option value="one-way">One-way (Broadcast)</option><option value="interactive">Interactive (Meeting)</option></select></div>
        </div>
        <div class="form-group"><label class="form-label" for="new-desc">Description</label><textarea id="new-desc" rows="3" placeholder="Brief description of this broadcast..."></textarea></div>
        <div style="display:flex;gap:var(--space-3)">
          <button class="btn btn-primary" id="save-sched-btn">Save Broadcast</button>
          <button class="btn btn-ghost" id="clear-sched-btn">Clear</button>
        </div>
      </div>
      <div class="panel-card">
        <div class="panel-card-title">Scheduled Broadcasts</div>
        <div id="schedule-list"></div>
      </div>
    </div>
  `;
  renderScheduleList();
  const saveBtn = document.getElementById('save-sched-btn');
  const clearBtn = document.getElementById('clear-sched-btn');
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const title = document.getElementById('new-title').value.trim();
      const date = document.getElementById('new-date').value;
      const time = document.getElementById('new-time').value;
      const privacy = document.getElementById('new-privacy').value;
      const mode = document.getElementById('new-mode').value;
      const desc = document.getElementById('new-desc').value.trim();
      if (!title || !date || !time) { showToast('Please fill in title, date and time','error'); return; }
      const newSched = { id:'sch'+Date.now(), title, date, time, privacy, mode, desc };
      const editIdx = saveBtn.dataset.editIdx;
      if (editIdx !== undefined && editIdx !== '') {
        AppState.schedules[parseInt(editIdx)] = newSched;
        delete saveBtn.dataset.editIdx;
      } else {
        AppState.schedules.push(newSched);
      }
      saveState(); renderScheduleList();
      showToast('Broadcast saved!','success');
      ['new-title','new-date','new-time','new-desc'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
    });
  }
  if (clearBtn) clearBtn.addEventListener('click', () => {
    ['new-title','new-date','new-time','new-desc'].forEach(id => { const el = document.getElementById(id); if(el) el.value=''; });
    if (saveBtn) delete saveBtn.dataset.editIdx;
  });
}

function renderDashRecordings(content) {
  const allRecordings = [
    { id:'r001', title:'Sunday Service — Nov 24', date:'Nov 24, 2026', duration:'1:12:34', size:'1.4 GB', views:1240, visibility:'public', category:'sermons' },
    { id:'r002', title:'Bible Study — Romans Ch.8', date:'Nov 20, 2026', duration:'52:10', size:'900 MB', views:412, visibility:'unlisted', category:'bible-study' },
    { id:'r003', title:'Youth Service — Calling', date:'Nov 17, 2026', duration:'45:00', size:'780 MB', views:890, visibility:'public', category:'youth' },
    ...AppState.recordings
  ];

  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Recordings Library</h1><p class="dash-desc">Manage your recorded broadcasts. Recordings made in AltarStream Studio appear here automatically.</p></div>
    <div class="panel-card">
      <div class="panel-card-title" style="display:flex;justify-content:space-between;align-items:center">
        Recordings
        <span class="text-xs text-muted">${allRecordings.length} recordings</span>
      </div>
      <div class="table-wrap">
        <table aria-label="Recordings library">
          <thead><tr><th>Title</th><th>Date</th><th>Duration</th><th>Size</th><th>Views</th><th>Visibility</th><th>Category</th><th>Actions</th></tr></thead>
          <tbody>
            ${allRecordings.map(r => `
              <tr>
                <td><strong>${esc(r.title)}</strong></td>
                <td>${esc(r.date)}</td>
                <td>${esc(r.duration)}</td>
                <td>${esc(r.size)}</td>
                <td>${esc(fmt(r.views))}</td>
                <td><span class="badge badge-${r.visibility==='public'?'new':'demo'}">${esc(r.visibility)}</span></td>
                <td>${esc(r.category)}</td>
                <td><button class="btn btn-sm btn-ghost">Edit</button></td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
  content.querySelectorAll('button.btn-ghost').forEach(btn => {
    btn.addEventListener('click', () => showToast('Edit recording (demo — full editor in production)', 'info'));
  });
}

function renderDashAnalytics(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Analytics</h1><p class="dash-desc">Track your audience, watch time and engagement across all broadcasts.</p></div>
    <div class="stat-grid">
      <div class="stat-card"><div class="stat-label">Views This Month</div><div class="stat-value">12,840</div><div class="stat-change">↑ 23%</div></div>
      <div class="stat-card"><div class="stat-label">Watch Hours</div><div class="stat-value">4,210</div><div class="stat-change">↑ 18%</div></div>
      <div class="stat-card"><div class="stat-label">Avg. Watch Time</div><div class="stat-value">24 min</div><div class="stat-change">↑ 4 min</div></div>
      <div class="stat-card"><div class="stat-label">Engagement Rate</div><div class="stat-value">8.4%</div><div class="stat-change">↑ 1.2%</div></div>
    </div>
    <div class="panel-card">
      <div class="chart-title">Viewers Per Broadcast (Last 8)</div>
      <canvas id="analytics-chart" width="700" height="200" aria-label="Viewers per broadcast bar chart" role="img"></canvas>
    </div>
    <div class="grid-2">
      <div class="panel-card">
        <div class="panel-card-title">Top Countries</div>
        ${[['Nigeria',32],['USA',21],['UK',14],['Kenya',9],['Ghana',8],['Brazil',5],['Other',11]].map(([c,p])=>`
          <div style="display:flex;align-items:center;gap:var(--space-3);padding:var(--space-2) 0">
            <div style="flex:1;font-size:.85rem">${esc(c)}</div>
            <div style="width:120px;height:8px;background:var(--bg-tertiary);border-radius:4px;overflow:hidden"><div style="width:${p}%;height:100%;background:var(--gold)"></div></div>
            <div class="text-sm text-muted" style="min-width:32px;text-align:right">${p}%</div>
          </div>`).join('')}
      </div>
      <div class="panel-card">
        <div class="panel-card-title">Device Breakdown</div>
        <canvas id="device-chart" width="300" height="200" aria-label="Device breakdown pie chart" role="img"></canvas>
      </div>
    </div>
  `;
  // Draw bar chart
  setTimeout(() => {
    const canvas = document.getElementById('analytics-chart');
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext('2d');
    const data = [1240, 412, 890, 1680, 320, 2140, 980, 1540];
    const labels = ['Nov 3','Nov 10','Nov 17','Nov 20','Nov 21','Nov 23','Nov 24','Nov 25'];
    const max = Math.max(...data);
    const W = canvas.offsetWidth || 700; const H = 200;
    canvas.width = W; canvas.height = H;
    const pad = { top:20, right:20, bottom:40, left:60 };
    ctx.clearRect(0,0,W,H);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg-secondary').trim() || '#122236';
    ctx.fillRect(0,0,W,H);
    const chartW = W - pad.left - pad.right;
    const chartH = H - pad.top - pad.bottom;
    const barW = chartW / data.length * 0.6;
    const gap = chartW / data.length;
    // Grid lines
    for (let i=0;i<=4;i++) {
      const y = pad.top + chartH - (chartH/4*i);
      ctx.beginPath(); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth=1;
      ctx.moveTo(pad.left,y); ctx.lineTo(W-pad.right,y); ctx.stroke();
      ctx.fillStyle='rgba(168,184,204,.6)'; ctx.font='11px Inter,sans-serif'; ctx.textAlign='right';
      ctx.fillText(fmt(Math.round(max/4*i)), pad.left-6, y+4);
    }
    // Bars
    data.forEach((v,i) => {
      const x = pad.left + gap*i + (gap-barW)/2;
      const h = (v/max) * chartH;
      const y = pad.top + chartH - h;
      const grad = ctx.createLinearGradient(x,y,x,y+h);
      grad.addColorStop(0,'#c9a84c'); grad.addColorStop(1,'#9e7c33');
      ctx.fillStyle = grad;
      ctx.fillRect(x,y,barW,h);
      ctx.fillStyle='rgba(168,184,204,.7)'; ctx.font='10px Inter,sans-serif'; ctx.textAlign='center';
      ctx.fillText(labels[i], x+barW/2, H-pad.bottom+16);
    });

    // Device pie chart
    const devCanvas = document.getElementById('device-chart');
    if (!devCanvas || !devCanvas.getContext) return;
    const dctx = devCanvas.getContext('2d');
    const devices = [{label:'Mobile',pct:.52,color:'#c9a84c'},{label:'Desktop',pct:.31,color:'#3a7bd5'},{label:'Tablet',pct:.11,color:'#2fb06a'},{label:'TV',pct:.06,color:'#e05252'}];
    const DW = devCanvas.offsetWidth || 300; const DH = 200;
    devCanvas.width=DW; devCanvas.height=DH;
    dctx.clearRect(0,0,DW,DH);
    const cx=DW/2-30, cy=DH/2+10, r=70;
    let angle=0;
    devices.forEach(d=>{
      const slice=d.pct*Math.PI*2;
      dctx.beginPath(); dctx.moveTo(cx,cy);
      dctx.arc(cx,cy,r,angle,angle+slice);
      dctx.closePath(); dctx.fillStyle=d.color; dctx.fill();
      angle+=slice;
    });
    // Legend
    devices.forEach((d,i)=>{
      const lx=DW-80, ly=30+i*28;
      dctx.fillStyle=d.color; dctx.fillRect(lx,ly-10,12,12);
      dctx.fillStyle='rgba(168,184,204,.85)'; dctx.font='11px Inter,sans-serif'; dctx.textAlign='left';
      dctx.fillText(d.label+' '+Math.round(d.pct*100)+'%', lx+16, ly);
    });
  }, 100);
}

function renderDashTeam(content) {
  const roles = [
    { name:'Pastor James K.', role:'Host', email:'pastor@demo.com', perms:['broadcast','analytics','team','recording','graphics','moderation','giving','settings'] },
    { name:'Deacon Peter A.', role:'Admin', email:'peter@demo.com', perms:['broadcast','analytics','recording','graphics','moderation'] },
    { name:'Sister Grace N.', role:'Moderator', email:'grace@demo.com', perms:['moderation'] },
    { name:'Brother Emmanuel', role:'Camera Operator', email:'eman@demo.com', perms:['camera'] },
    { name:'Worship Leader Amara', role:'Presenter', email:'amara@demo.com', perms:['graphics','lyrics'] },
  ];
  const allPerms = ['broadcast','camera','graphics','lyrics','moderation','analytics','recording','team','giving','settings'];

  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Team &amp; Roles</h1><p class="dash-desc">Manage your production team and their permissions.</p></div>
    <div class="panel-card">
      <div class="panel-card-title">Team Members</div>
      <div class="table-wrap">
        <table aria-label="Team members and roles">
          <thead>
            <tr>
              <th>Name</th>
              <th>Role</th>
              <th>Email</th>
              ${allPerms.map(p=>`<th style="font-size:.7rem;text-transform:capitalize">${esc(p)}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${roles.map(r=>`
              <tr>
                <td><strong>${esc(r.name)}</strong></td>
                <td><span class="badge badge-${r.role==='Host'?'new':r.role==='Admin'?'demo':'upcoming'}">${esc(r.role)}</span></td>
                <td class="text-sm text-muted">${esc(r.email)}</td>
                ${allPerms.map(p=>`<td style="text-align:center">${r.perms.includes(p)?'<span style="color:var(--accent-green)">✓</span>':'<span style="color:var(--border)">—</span>'}</td>`).join('')}
              </tr>`).join('')}
          </tbody>
        </table>
      </div>
    </div>
    <div class="panel-card">
      <div class="panel-card-title">Invite Team Member</div>
      <div class="form-row">
        <div class="form-group"><label class="form-label" for="inv-email">Email Address</label><input type="email" id="inv-email" placeholder="teamember@church.com" /></div>
        <div class="form-group"><label class="form-label" for="inv-role">Role</label><select id="inv-role"><option>Host</option><option>Co-Host</option><option>Admin</option><option>Camera Operator</option><option>Presenter</option><option>Moderator</option><option>Sound Engineer</option></select></div>
      </div>
      <button class="btn btn-primary" id="inv-btn">Send Invitation (Demo)</button>
    </div>
  `;
  const invBtn = document.getElementById('inv-btn');
  if (invBtn) invBtn.addEventListener('click', () => {
    const email = document.getElementById('inv-email').value.trim();
    const role = document.getElementById('inv-role').value;
    if (!email) { showToast('Please enter an email address','error'); return; }
    showToast(`Invitation sent to ${email} as ${role} (demo)`, 'success');
    document.getElementById('inv-email').value = '';
  });
}

function renderDashModeration(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Moderation</h1><p class="dash-desc">Configure chat moderation and content safety settings.</p></div>
    <div class="panel-card">
      <div class="panel-card-title">Banned Words</div>
      <p class="text-sm text-muted" style="margin-bottom:var(--space-4)">Words or phrases in this list will be automatically blocked from live chat. Separate with commas.</p>
      <div class="form-group"><label class="form-label" for="banned-words">Banned Words / Phrases</label><textarea id="banned-words" rows="4" placeholder="word1, word2, phrase to block..."></textarea></div>
      <button class="btn btn-primary" id="save-moderation">Save Moderation Settings</button>
    </div>
    <div class="panel-card">
      <div class="panel-card-title">Chat Settings</div>
      <div class="role-row">
        <div>
          <div style="font-weight:500">Slow Mode</div>
          <div class="text-sm text-muted">Limit how often users can send messages</div>
        </div>
        <label class="toggle" aria-label="Enable slow mode">
          <input type="checkbox" id="slow-mode-toggle" />
          <span class="toggle-slider"></span>
        </label>
      </div>
      <div id="slow-mode-opts" style="display:none;padding:var(--space-4) 0;border-bottom:1px solid var(--border)">
        <label class="form-label" for="slow-interval">Message interval (seconds)</label>
        <input type="number" id="slow-interval" value="10" min="1" max="300" style="max-width:120px" />
      </div>
      <div class="role-row">
        <div><div style="font-weight:500">Chat Requires Approval</div><div class="text-sm text-muted">Messages must be approved before appearing</div></div>
        <label class="toggle" aria-label="Enable chat approval"><input type="checkbox" /><span class="toggle-slider"></span></label>
      </div>
      <div class="role-row">
        <div><div style="font-weight:500">Allow Reactions</div><div class="text-sm text-muted">Viewers can send emoji reactions</div></div>
        <label class="toggle" aria-label="Allow reactions"><input type="checkbox" checked /><span class="toggle-slider"></span></label>
      </div>
    </div>
  `;
  const slowToggle = document.getElementById('slow-mode-toggle');
  if (slowToggle) slowToggle.addEventListener('change', () => {
    const opts = document.getElementById('slow-mode-opts');
    if (opts) opts.style.display = slowToggle.checked ? 'block' : 'none';
  });
  const saveBtn = document.getElementById('save-moderation');
  if (saveBtn) saveBtn.addEventListener('click', () => showToast('Moderation settings saved','success'));
}

function renderDashGiving(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Giving Settings</h1><p class="dash-desc">Configure your digital giving and donation campaigns.</p></div>
    <div class="badge badge-demo" style="margin-bottom:var(--space-5)">Demo — No real payments processed. In production, this would connect to Stripe, PayStack or Flutterwave.</div>
    <div class="panel-card">
      <div class="panel-card-title">Giving Configuration</div>
      <div class="form-group"><label class="form-label" for="g-currency">Default Currency</label>
        <select id="g-currency"><option value="USD">USD — US Dollar</option><option value="GBP">GBP — British Pound</option><option value="NGN">NGN — Nigerian Naira</option><option value="KES">KES — Kenyan Shilling</option><option value="GHS">GHS — Ghanaian Cedi</option><option value="ZAR">ZAR — South African Rand</option><option value="BRL">BRL — Brazilian Real</option></select></div>
      <div class="form-group"><label class="form-label" for="g-desc">Giving Description</label><textarea id="g-desc" rows="3" placeholder="Your generosity supports our ministry and enables us to reach people around the world."></textarea></div>
      <div class="form-group"><label class="form-label" for="g-amounts">Default Suggested Amounts (comma-separated)</label><input type="text" id="g-amounts" value="10, 25, 50, 100, 250" /></div>
      <div class="role-row">
        <div><div style="font-weight:500">Show Giving Button During Broadcasts</div></div>
        <label class="toggle"><input type="checkbox" checked /><span class="toggle-slider"></span></label>
      </div>
      <div class="role-row">
        <div><div style="font-weight:500">Allow Recurring Giving</div></div>
        <label class="toggle"><input type="checkbox" /><span class="toggle-slider"></span></label>
      </div>
      <button class="btn btn-primary" style="margin-top:var(--space-5)" id="save-giving-btn">Save Giving Settings</button>
    </div>
  `;
  const btn = document.getElementById('save-giving-btn');
  if (btn) btn.addEventListener('click', () => showToast('Giving settings saved (demo)', 'success'));
}

function renderDashStorage(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Storage &amp; Retention</h1><p class="dash-desc">Manage your recording storage and content retention policy.</p></div>
    <div class="panel-card">
      <div class="panel-card-title">Storage Usage</div>
      <div style="margin-bottom:var(--space-5)">
        <div class="flex-between" style="margin-bottom:var(--space-2)"><span class="text-sm">3.2 GB used of 10 GB</span><span class="text-sm text-muted">32%</span></div>
        <div style="height:12px;background:var(--bg-tertiary);border-radius:6px;overflow:hidden"><div style="width:32%;height:100%;background:var(--gold)"></div></div>
      </div>
      <div class="form-group"><label class="form-label" for="ret-policy">Auto-Delete Recordings Older Than</label>
        <select id="ret-policy"><option value="never">Never (keep all)</option><option value="90">90 days</option><option value="180">180 days</option><option value="365">1 year</option></select></div>
      <div class="form-group"><label class="form-label" for="rec-quality">Recording Quality</label>
        <select id="rec-quality"><option value="1080">1080p (larger files)</option><option value="720" selected>720p (recommended)</option><option value="480">480p (smaller files)</option></select></div>
      <button class="btn btn-primary" id="save-storage-btn">Save Settings</button>
    </div>
    <div class="panel-card">
      <div class="panel-card-title">Upgrade Storage</div>
      <p class="text-sm text-muted" style="margin-bottom:var(--space-5)">Need more space? Upgrade your plan to get more storage.</p>
      <div style="display:flex;gap:var(--space-4)"><a href="#/pricing" class="btn btn-primary">View Plans</a></div>
    </div>
  `;
  const btn = document.getElementById('save-storage-btn');
  if (btn) btn.addEventListener('click', () => showToast('Storage settings saved', 'success'));
}

function renderDashStreamDest(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Stream Destination</h1><p class="dash-desc">Set where your church's live stream plays on the Watch page. Supports YouTube, Vimeo and HLS.</p></div>
    <div class="panel-card">
      <div class="panel-card-title">Embed URL / Stream Destination</div>
      <div class="form-group">
        <label class="form-label" for="stream-dest-input">Stream URL</label>
        <input type="url" id="stream-dest-input" placeholder="https://www.youtube.com/embed/VIDEOID or https://player.vimeo.com/video/ID or https://stream.example.com/live.m3u8" value="${esc(AppState.broadcastDest)}" />
        <div class="form-hint">Paste a YouTube embed URL (youtube.com/embed/...), Vimeo embed URL (player.vimeo.com/video/...), or an HLS manifest URL (.m3u8). The Watch page will embed this player for your viewers.</div>
      </div>
      <div id="url-validation-msg" role="alert" aria-live="polite" style="font-size:.85rem;margin-bottom:var(--space-4)"></div>
      <button class="btn btn-primary" id="save-dest-btn">Save Stream Destination</button>
      <button class="btn btn-ghost" id="clear-dest-btn" style="margin-left:var(--space-3)">Clear</button>
    </div>
    <div class="panel-card">
      <div class="panel-card-title">How It Works</div>
      <ul style="color:var(--text-secondary);font-size:.875rem;list-style:none;display:flex;flex-direction:column;gap:var(--space-3)">
        <li>1. Paste a YouTube Live embed URL (<code>https://www.youtube.com/embed/LIVE_VIDEO_ID?autoplay=1</code>)</li>
        <li>2. Or a Vimeo embed URL (<code>https://player.vimeo.com/video/VIDEO_ID?autoplay=1</code>)</li>
        <li>3. Or an HLS stream URL — in production, AltarStream Studio's "Go Live" button would generate one automatically via a WebRTC/RTMP backend.</li>
        <li>4. Your church's Watch page will embed this player for all viewers.</li>
      </ul>
      <p class="text-sm text-muted" style="margin-top:var(--space-4)">GitHub Pages cannot serve live video to others. This setting lets you embed an external live stream you are running on YouTube/Vimeo into your AltarStream church page.</p>
    </div>
  `;
  const saveBtn = document.getElementById('save-dest-btn');
  const clearBtn = document.getElementById('clear-dest-btn');
  const inp = document.getElementById('stream-dest-input');
  const msg = document.getElementById('url-validation-msg');

  function validateURL(url) {
    if (!url) return { ok: true, msg: '' };
    if (url.includes('youtube.com/embed/') || url.includes('player.vimeo.com/video/') || url.endsWith('.m3u8')) {
      return { ok: true, msg: '✓ Valid stream URL format', color: 'var(--accent-green)' };
    }
    return { ok: false, msg: '✗ Invalid URL. Use a YouTube embed, Vimeo embed, or .m3u8 HLS URL.', color: 'var(--accent-red)' };
  }

  if (inp) {
    inp.addEventListener('input', () => {
      const { ok, msg: m, color } = validateURL(inp.value.trim());
      if (msg) { msg.textContent = m; msg.style.color = color || ''; }
    });
  }
  if (saveBtn) {
    saveBtn.addEventListener('click', () => {
      const url = inp ? inp.value.trim() : '';
      const { ok, msg: m, color } = validateURL(url);
      if (!ok) { showToast(m, 'error'); return; }
      AppState.broadcastDest = url;
      saveState();
      showToast('Stream destination saved!', 'success');
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (inp) inp.value = '';
      AppState.broadcastDest = '';
      saveState();
      if (msg) msg.textContent = '';
      showToast('Stream destination cleared', 'info');
    });
  }
}

function renderDashSecurity(content) {
  content.innerHTML = `
    <div class="dash-header"><h1 class="dash-title">Security Settings</h1><p class="dash-desc">Manage account security and access controls.</p></div>
    <div class="badge badge-demo" style="margin-bottom:var(--space-5)">Demo — Security settings are shown here as a UI demo. No real security changes are applied.</div>
    <div class="panel-card">
      <div class="panel-card-title">Password &amp; Authentication</div>
      <div class="role-row"><div><div style="font-weight:500">Two-Factor Authentication</div><div class="text-sm text-muted">Require a code from your authenticator app when signing in</div></div>
        <label class="toggle"><input type="checkbox" /><span class="toggle-slider"></span></label></div>
      <div class="role-row"><div><div style="font-weight:500">Login Notifications</div><div class="text-sm text-muted">Email me when someone signs in to this account</div></div>
        <label class="toggle"><input type="checkbox" checked /><span class="toggle-slider"></span></label></div>
      <div style="margin-top:var(--space-5)"><button class="btn btn-secondary">Change Password (Demo)</button></div>
    </div>
    <div class="panel-card">
      <div class="panel-card-title">Broadcast Privacy Defaults</div>
      <div class="form-group"><label class="form-label" for="def-privacy">Default broadcast privacy</label>
        <select id="def-privacy"><option>Public</option><option>Unlisted</option><option>Private</option></select></div>
      <div class="role-row"><div><div style="font-weight:500">Enable Waiting Room by Default</div><div class="text-sm text-muted">Viewers must be admitted before joining private broadcasts</div></div>
        <label class="toggle"><input type="checkbox" /><span class="toggle-slider"></span></label></div>
      <button class="btn btn-primary" style="margin-top:var(--space-5)" id="save-security-btn">Save Security Settings</button>
    </div>
  `;
  const btn = document.getElementById('save-security-btn');
  if (btn) btn.addEventListener('click', () => showToast('Security settings saved (demo)', 'success'));
}

/* ── SECTION 14: STUDIO (stub — full in studio.js) ───────── */
function renderStudio(root) {
  if (typeof renderStudioFull === 'function') {
    renderStudioFull(root);
  } else {
    root.innerHTML = '<div class="container section"><div class="page-loader"><div class="spinner"></div></div></div>';
  }
}

/* ── SECTION 15: GLOBAL HELPERS ───────────────────────────── */
window.setReminderForEvent = function(eventId) {
  const ev = DEMO_EVENTS.find(e => e.id === eventId);
  if (!ev) { showToast('Event not found','error'); return; }
  if (!('Notification' in window)) {
    showToast('Notifications not supported in this browser','error'); return;
  }
  Notification.requestPermission().then(perm => {
    if (perm === 'granted') {
      AppState.reminders.push({ eventId, eventTitle: ev.title, date: ev.date });
      saveState();
      showToast('Reminder set for: ' + ev.title, 'success');
      new Notification('AltarStream Reminder', { body: ev.title + ' on ' + ev.date + ' at ' + ev.time });
    } else {
      AppState.reminders.push({ eventId, eventTitle: ev.title, date: ev.date });
      saveState();
      showToast('Reminder saved locally (notification permission denied — stored in browser)', 'info', 5000);
    }
  }).catch(() => {
    AppState.reminders.push({ eventId, eventTitle: ev.title, date: ev.date });
    saveState();
    showToast('Reminder saved locally', 'info');
  });
};

/* ── SECTION 16: INIT ─────────────────────────────────────── */
function init() {
  loadState();
  applyTheme(AppState.theme);

  // Theme toggle
  const themeToggle = document.getElementById('theme-toggle');
  if (themeToggle) themeToggle.addEventListener('click', toggleTheme);

  // Hamburger
  const hamburger = document.getElementById('hamburger-btn');
  const navMenu = document.getElementById('nav-menu');
  if (hamburger && navMenu) {
    hamburger.addEventListener('click', () => {
      const open = hamburger.getAttribute('aria-expanded') === 'true';
      hamburger.setAttribute('aria-expanded', String(!open));
      navMenu.classList.toggle('open', !open);
    });
    // Close on nav click
    navMenu.querySelectorAll('.nav-link').forEach(a => {
      a.addEventListener('click', () => {
        hamburger.setAttribute('aria-expanded','false');
        navMenu.classList.remove('open');
      });
    });
    // Close on outside click
    document.addEventListener('click', e => {
      if (!hamburger.contains(e.target) && !navMenu.contains(e.target)) {
        hamburger.setAttribute('aria-expanded','false');
        navMenu.classList.remove('open');
      }
    });
  }

  // Router
  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

document.addEventListener('DOMContentLoaded', init);
