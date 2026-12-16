import { Language, TokenId } from '../types/game';

export const TOKEN_META: Record<
  TokenId,
  {
    image: string;
    color: string;
    ring: string;
    name: Record<Language, string>;
    motto: Record<Language, string>;
    reactions: {
      buy: Record<Language, string[]>;
      rent: Record<Language, string[]>;
      win: Record<Language, string[]>;
      jail: Record<Language, string[]>;
    };
  }
> = {
  carthage: {
    image: '/src/assets/images/token_carthage_1797264572302.jpg',
    color: '#B91C1C',
    ring: 'ring-[#B91C1C]',
    name: {
      en: 'Hannibal Barca',
      fr: 'Hannibal Barca',
      ar: 'حنبعل القرطاجي',
    },
    motto: {
      en: 'Carthaginian Warrior',
      fr: 'Guerrier Carthaginois',
      ar: 'محارب قرطاجي',
    },
    reactions: {
      buy: {
        en: ['Carthage claims this territory!', 'Onward to glory & dinars!'],
        fr: ['Carthage revendique cette terre !', 'En avant vers la gloire !'],
        ar: ['قرطاج تضم هذه الأرض!', 'إلى المجد والدينار!'],
      },
      rent: {
        en: ['Even Rome paid less than this!', 'A tactical setback, warrior!'],
        fr: ['Même Rome coûtait moins cher !', 'Repli stratégique !'],
        ar: ['حتى روما لم تطلب هذا الإيجار!', 'تراجع تكتيكي يا بطل!'],
      },
      win: {
        en: ['Victory for Carthage!', 'Unstoppable like crossing the Alps!'],
        fr: ['Victoire pour Carthage !', 'Invincible comme aux Alpes !'],
        ar: ['النصر لقرطاج!', 'لا يُقهر كعبور جبال الألب!'],
      },
      jail: {
        en: ['No walls can hold Hannibal!', 'Wait till my elephants arrive!'],
        fr: ['Aucun mur ne retient Hannibal !', 'Attendez mes éléphants !'],
        ar: ['لا جدران تحبس حنبعل!', 'انتظروا وصول أفيالي!'],
      },
    },
  },
  chechia: {
    image: '/src/assets/images/token_chechia_1797264572053.jpg',
    color: '#164E9F',
    ring: 'ring-[#164E9F]',
    name: {
      en: 'Tunisian Merchant',
      fr: 'Marchand Tunisien',
      ar: 'التاجر التونسي',
    },
    motto: {
      en: 'Master of the Souk',
      fr: 'Maître du Souk',
      ar: 'تاجر المدينة العتيقة',
    },
    reactions: {
      buy: {
        en: ['A golden bargain, my friend!', 'Fresh jasmine & fine profits!'],
        fr: ['Une affaire en or, mon ami !', 'Du jasmin et des bénéfices !'],
        ar: ['صفقة ذهبية يا صديقي!', 'ربح مبارك في السوق!'],
      },
      rent: {
        en: ['Aywa! My coin pouch is crying!', 'Let us negotiate a discount!'],
        fr: ['Aïe ! Ma bourse pleure !', 'On peut négocier le prix ?'],
        ar: ['آه! محفظتي تبكي الآن!', 'هل من تخفيض للتاجر؟'],
      },
      win: {
        en: ['Tea & makroudh for everyone!', 'The best deal in Tunisia!'],
        fr: ['Thé et makroudh pour tous !', 'La meilleure affaire du pays !'],
        ar: ['الشاي والمقروض للجميع!', 'أفضل صفقة في تونس!'],
      },
      jail: {
        en: ['I was only selling chechias!', 'Someone fetch my tea!'],
        fr: ['Je vendais juste des chéchias !', 'Apportez-moi un thé !'],
        ar: ['كنت أبيع الشاشية فقط!', 'أحضروا لي الشاي بالسجن!'],
      },
    },
  },
  fennec: {
    image: '/src/assets/images/token_fennec_1797264572553.jpg',
    color: '#0F766E',
    ring: 'ring-[#0F766E]',
    name: {
      en: 'Tunisian Pirate',
      fr: 'Corsaire Tunisien',
      ar: 'القرصان التونسي',
    },
    motto: {
      en: 'Barbary Corsair',
      fr: 'Corsaire de Méditerranée',
      ar: 'قرصان المتوسط',
    },
    reactions: {
      buy: {
        en: ['Arrr! Treasure island secured!', 'Hoist the crimson flag!'],
        fr: ['À l’abordage ! Trésor capturé !', 'Hissez le pavillon rouge !'],
        ar: ['آآر! هذه الجزيرة غنيمتي!', 'ارفعوا راية القرصان!'],
      },
      rent: {
        en: ['Blistering barnacles, heavy toll!', 'You plundered my doubloons!'],
        fr: ['Mille sabords, quel péage !', 'Vous pillez mon coffre !'],
        ar: ['يا للهول! ضريبة بحرية ثقيلة!', 'لقد نهبتم كنزي!'],
      },
      win: {
        en: ['Ruler of the Mediterranean!', 'All dinars belong to the crew!'],
        fr: ['Roi de la Méditerranée !', 'Le trésor est à nous !'],
        ar: ['سيد البحر المتوسط!', 'كل الدنانير للطاقم!'],
      },
      jail: {
        en: ['Thrown in the brig again!', 'Where is my trusty cutlass?'],
        fr: ['Encore au cachot !', 'Où est passé mon sabre ?'],
        ar: ['في الزنزانة من جديد!', 'أين سيفي البحري؟'],
      },
    },
  },
  falcon: {
    image: '/src/assets/images/token_falcon_1797264572353.jpg',
    color: '#B45309',
    ring: 'ring-[#B45309]',
    name: {
      en: 'Tunisian Businessman',
      fr: 'Homme d’Affaires',
      ar: 'رجل الأعمال التونسي',
    },
    motto: {
      en: 'Modern Tycoon',
      fr: 'Magnat Moderne',
      ar: 'مستثمر عصري',
    },
    reactions: {
      buy: {
        en: ['Signed, sealed, high ROI!', 'Adding this to my Lac portfolio!'],
        fr: ['Signé ! Rendement optimal !', 'Direction Les Berges du Lac !'],
        ar: ['تم التوقيع! عائد استثماري ممتاز!', 'صفقة ناجحة بامتياز!'],
      },
      rent: {
        en: ['Not in my quarterly budget!', 'Time to call my accountant!'],
        fr: ['Hors budget ce trimestre !', 'J’appelle mon comptable !'],
        ar: ['خارج ميزانية هذا الشهر!', 'سأتصل بالمحاسب فوراً!'],
      },
      win: {
        en: ['Stock skyrocketed! Pure profit!', 'Bonus checks all around!'],
        fr: ['Action en hausse ! Profit pur !', 'Prime exceptionnelle !'],
        ar: ['أرباح قياسية في البورصة!', 'مكافأة نجاح كبرى!'],
      },
      jail: {
        en: ['Pause all board meetings!', 'My lawyer will handle this!'],
        fr: ['Annulez mes réunions !', 'Mon avocat arrive !'],
        ar: ['ألغوا جميع الاجتماعات!', 'محاميّ في الطريق!'],
      },
    },
  },
  nomad: {
    image: '',
    color: '#7C3AED',
    ring: 'ring-[#7C3AED]',
    name: {
      en: 'Sahara Nomad',
      fr: 'Nomade du Sahara',
      ar: 'رحالة الصحراء',
    },
    motto: {
      en: 'Desert Star Navigator',
      fr: 'Guide des Dunes',
      ar: 'دليل الواحات والرمال',
    },
    reactions: {
      buy: {
        en: ['A fresh oasis joins the caravan!', 'Blessed dunes & water!'],
        fr: ['Une oasis rejoint la caravane !', 'Dunes bénies !'],
        ar: ['واحة جديدة تنضم للقافلة!', 'بركة الصحراء والرمال!'],
      },
      rent: {
        en: ['Steep toll for a desert traveler!', 'May the wind forgive this fee!'],
        fr: ['Quel péage pour un voyageur !', 'Le désert coûte cher !'],
        ar: ['إيجار باهظ لعابر السبيل!', 'يا ساتر من مصاريف الرحلة!'],
      },
      win: {
        en: ['The golden caravan rules Tunisia!', 'Mint tea under the Sahara stars!'],
        fr: ['La caravane règne sur la Tunisie !', 'Thé à la menthe sous les étoiles !'],
        ar: ['القافلة الذهبية تسود تونس!', 'شاي بالنعناع تحت نجوم الصحراء!'],
      },
      jail: {
        en: ['No sand wall holds a nomad!', 'Wait till midnight!'],
        fr: ['Aucun mur ne retient un nomade !', 'À bientôt sous les étoiles !'],
        ar: ['لا جدار يحبس الرحالة!', 'الحرية قريبة مع الفجر!'],
      },
    },
  },
  artist: {
    image: '',
    color: '#059669',
    ring: 'ring-[#059669]',
    name: {
      en: 'Sidi Bou Artist',
      fr: 'Artiste de Sidi Bou',
      ar: 'فنان سيدي بوسعيد',
    },
    motto: {
      en: 'Blue & White Maestro',
      fr: 'Maître Bleu & Blanc',
      ar: 'مبدع الأزرق والأبيض',
    },
    reactions: {
      buy: {
        en: ['What a canvas of jasmine & sea!', 'Inspired investment!'],
        fr: ['Un tableau de jasmin et mer !', 'Investissement inspiré !'],
        ar: ['لوحة فنية من الياسمين والبحر!', 'استثمار ملهم وجميل!'],
      },
      rent: {
        en: ['Paying rent hurts my paintbrush!', 'Too expensive for a melody!'],
        fr: ['Ce loyer brise mon pinceau !', 'Trop cher pour une mélodie !'],
        ar: ['هذا الإيجار يكسر ريشتي!', 'غالٍ جداً على فنان بسيط!'],
      },
      win: {
        en: ['A masterpiece victory!', 'Bravo! Music & color triumph!'],
        fr: ['Une victoire chef-d’œuvre !', 'Bravo ! Musique et couleur !'],
        ar: ['انتصار فني رائع!', 'برافو! الفوز بالإبداع والألحان!'],
      },
      jail: {
        en: ['Even prison walls need painting!', 'I will sketch my escape!'],
        fr: ['Je vais peindre cette cellule !', 'Je dessine mon évasion !'],
        ar: ['حتى جدران السجن سأرسم عليها!', 'سأرسم طريق الحرية!'],
      },
    },
  },
};

export interface Translations {
  appTitle: string;
  appSubtitle: string;
  continueGame: string;
  newGame: string;
  profiles: string;
  howToPlay: string;
  playersCount: string;
  players: string;
  startGame: string;
  human: string;
  aiBot: string;
  casual: string;
  strategist: string;
  tycoon: string;
  playerName: string;
  chooseToken: string;
  language: string;
  soundOn: string;
  soundOff: string;
  turn: string;
  rollDice: string;
  rolling: string;
  endTurn: string;
  buyProperty: string;
  auction: string;
  payBail: string;
  useJailCard: string;
  rollForDoubles: string;
  inJail: string;
  justVisiting: string;
  freeParkingLottery: string;
  lotteryJackpot: string;
  pickTicket: string;
  lotterySubtitle: string;
  youWon: string;
  ownedBy: string;
  unowned: string;
  mortgaged: string;
  price: string;
  rent: string;
  baseRent: string;
  colorSetBonus: string;
  shop: string;
  shops: string;
  hotel: string;
  buildShop: string;
  buildHotel: string;
  sellBuilding: string;
  mortgage: string;
  unmortgage: string;
  portfolio: string;
  trade: string;
  activity: string;
  cash: string;
  netWorth: string;
  properties: string;
  close: string;
  confirm: string;
  cancel: string;
  bid: string;
  passBid: string;
  currentBid: string;
  leadingBidder: string;
  noBidsYet: string;
  debtAlert: string;
  raiseCashHint: string;
  payDebt: string;
  declareBankruptcy: string;
  gameOver: string;
  winsTheGame: string;
  playAgain: string;
  backToMenu: string;
  saveExit: string;
  savedNotice: string;
  proposeTrade: string;
  selectPartner: string;
  yourOffer: string;
  theirOffer: string;
  cashOffer: string;
  executeTrade: string;
  noPropertiesOwned: string;
  rulesTitle: string;
  rulesList: string[];
  profilesTitle: string;
  createProfile: string;
  gamesPlayed: string;
  wins: string;
  bestWealth: string;
  deedsBought: string;
  deleteProfile: string;
  profileOptional: string;
  noneGuest: string;
  zoomBoard: string;
  fitBoard: string;
  tapSquareHint: string;
  goCollect: string;
  taxPaid: string;
  rentPaid: string;
  boughtFor: string;
  builtOn: string;
  bankruptLabel: string;
  jailCards: string;
  doublesBonus: string;
  threeDoublesJail: string;
  tnd: string;
  monopolyOwned: string;
  sellPropertyToBank: string;
  sellFor: string;
  phoneApp: string;
  spotifyTitle: string;
  connectSpotify: string;
  disconnectSpotify: string;
  spotifyConnected: string;
  spotifyPlaylists: string;
  tunisiaPlaylists: string;
  searchMusic: string;
  searchPlaceholder: string;
  nowPlaying: string;
  oauthSetupHint: string;
  callbackUrlLabel: string;
  copyUrl: string;
  copied: string;
  premiumPlaybackHint: string;
  noResults: string;
  weatherTitle: string;
  timeOfDayTitle: string;
  autoMode: string;
  sunny: string;
  sandstorm: string;
  rainThunder: string;
  foggy: string;
  dayTime: string;
  sunsetTime: string;
  nightTime: string;
  settingsTitle: string;
  graphicsQuality: string;
  qualityHigh: string;
  qualityMedium: string;
  qualityBattery: string;
  musicVolume: string;
  ambientVolume: string;
  sfxVolume: string;
  regionLabel: string;
  regionDesert: string;
  regionCoast: string;
  regionHistoric: string;
  regionUrban: string;
  tunisianHits: string;
  spotifyLivePlayer: string;
  pasteSpotifyLink: string;
  loadLink: string;
  instrumentalRadio: string;
  connectAccountBtn: string;
  addMySongs: string;
  mySongsTitle: string;
  fullTrackBadge: string;
  previewBadge: string;
  spotifyEmbedFullHint: string;
  likedSongs: string;
  playPlaylist: string;
  spotifySdkActive: string;
  spotifySdkConnecting: string;
  spotifyFreeLimitation: string;
  spotifyMobileDrmHint: string;
  seekBackward15: string;
  seekForward15: string;
  spotifyPlaylistsResults: string;
  localMatchTab: string;
  onlineRoomTab: string;
  createRoom: string;
  joinRoom: string;
  roomCodeLabel: string;
  roomCodePlaceholder: string;
  copyInviteLink: string;
  shareInvite: string;
  inviteCopied: string;
  waitingForHost: string;
  waitingForFriendHint: string;
  fillWithAI: string;
  leaveRoom: string;
  launchOnlineMatch: string;
  hostBadge: string;
  voiceChatTitle: string;
  micOn: string;
  micOff: string;
  muteVoice: string;
  unmuteVoice: string;
  voiceVolume: string;
  speakerOn: string;
  speakerMuted: string;
  audioOutput: string;
  speakingNow: string;
  yourTurnBadge: string;
  waitingTurnOf: string;
  micDeniedHint: string;
  micNoDeviceHint: string;
  roomNotFoundMsg: string;
  roomFullMsg: string;
  roomStartedMsg: string;
  needTwoPlayersMsg: string;
  liveConnected: string;
  reconnecting: string;
  visitWorld3D: string;
  continueJourney: string;
  npcVoiceLabel: string;
  voiceRegional: string;
  voiceMatchUi: string;
  replayVoice: string;
  missionCompleted: string;
  exploreModeHint: string;
  tap3dPropsHint: string;
  jailCellWaitHint: string;
  speakModeHint: string;
  voiceStudioTitle: string;
  recordedVoiceReady: string;
  subtitlesOnlyMode: string;
  recordOrUploadVoice: string;
  allSubtitlesToggle: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appTitle: 'Monopoly Tunisia',
    appSubtitle: 'Cities, Dinars & Mediterranean Fortune',
    continueGame: 'Continue Saved Game',
    newGame: 'Start New Match',
    profiles: 'Player Profiles',
    howToPlay: 'Rules & Guide',
    playersCount: 'Number of Players',
    players: 'Players',
    startGame: 'Launch Game',
    human: 'Human',
    aiBot: 'Smart AI',
    casual: 'Casual',
    strategist: 'Strategist',
    tycoon: 'Tycoon',
    playerName: 'Player Name',
    chooseToken: 'Token',
    language: 'Language',
    soundOn: 'Sound On',
    soundOff: 'Muted',
    turn: 'Turn',
    rollDice: 'Roll Dice',
    rolling: 'Rolling...',
    endTurn: 'End Turn',
    buyProperty: 'Buy',
    auction: 'Auction',
    payBail: 'Pay 50 TND Bail',
    useJailCard: 'Use Freedom Card',
    rollForDoubles: 'Roll Doubles to Escape',
    inJail: 'In Bardo Prison',
    justVisiting: 'Just Visiting',
    freeParkingLottery: 'Tunisian Lottery',
    lotteryJackpot: 'Lottery Pot',
    pickTicket: 'Draw Your Lucky Ticket',
    lotterySubtitle: 'Collect the pooled taxes plus a bonus Tunisian Lottery prize!',
    youWon: 'You collected',
    ownedBy: 'Owned by',
    unowned: 'Available',
    mortgaged: 'Mortgaged',
    price: 'Price',
    rent: 'Rent',
    baseRent: 'Base Rent',
    colorSetBonus: 'Double rent when full set owned',
    shop: 'Shop',
    shops: 'Shops',
    hotel: 'Hotel',
    buildShop: 'Build Shop',
    buildHotel: 'Build Hotel',
    sellBuilding: 'Sell Building',
    mortgage: 'Mortgage',
    unmortgage: 'Unmortgage',
    portfolio: 'Portfolio',
    trade: 'Trade',
    activity: 'History',
    cash: 'Cash',
    netWorth: 'Net Worth',
    properties: 'Deeds',
    close: 'Close',
    confirm: 'Confirm',
    cancel: 'Cancel',
    bid: 'Bid',
    passBid: 'Pass',
    currentBid: 'Current Bid',
    leadingBidder: 'Leading',
    noBidsYet: 'No bids yet',
    debtAlert: 'Insufficient Funds',
    raiseCashHint: 'Sell shops/hotels, mortgage deeds, or trade to raise',
    payDebt: 'Pay Now',
    declareBankruptcy: 'Declare Bankruptcy',
    gameOver: 'Match Complete',
    winsTheGame: 'wins Monopoly Tunisia!',
    playAgain: 'Play Again',
    backToMenu: 'Main Menu',
    saveExit: 'Save & Menu',
    savedNotice: 'Auto-saved',
    proposeTrade: 'Trade & Sell Properties',
    selectPartner: 'Select Trading Partner',
    yourOffer: 'You Give',
    theirOffer: 'You Receive',
    cashOffer: 'Cash (TND)',
    executeTrade: 'Accept & Complete Trade',
    noPropertiesOwned: 'No deeds owned yet.',
    rulesTitle: 'How to Play Monopoly Tunisia',
    rulesList: [
      'Each player starts with 1,500 TND. Roll the dice to travel across 40 Tunisian cities, stations, and utilities.',
      'Pass GO (Intilaq) to collect 200 TND. Roll doubles for an extra turn — but 3 doubles in a row sends you to Bardo Prison!',
      'Buy unowned land or trigger a live Auction. Own all cities of a color group to double base rent and build Shops (up to 4) and Hotels.',
      'All municipal taxes and fines fill the Tunisian Lottery Pot on Square 20. Land there to claim the Jackpot and draw a bonus ticket!',
      'Tap any square on the board at any time to inspect its deed, rents, and buildings.',
    ],
    profilesTitle: 'Tunisian Tycoon Profiles',
    createProfile: 'Add Profile',
    gamesPlayed: 'Games',
    wins: 'Wins',
    bestWealth: 'Best Wealth',
    deedsBought: 'Deeds',
    deleteProfile: 'Delete',
    profileOptional: 'Profile',
    noneGuest: 'Guest',
    zoomBoard: 'Zoom In',
    fitBoard: 'Fit Board',
    tapSquareHint: 'Tap any square to inspect deed',
    goCollect: 'passed GO and collected 200 TND',
    taxPaid: 'paid tax of',
    rentPaid: 'paid rent of',
    boughtFor: 'bought',
    builtOn: 'expanded',
    bankruptLabel: 'Bankrupt',
    jailCards: 'Jail Free',
    doublesBonus: 'Doubles! Roll again.',
    threeDoublesJail: '3 consecutive doubles! Sent to Bardo Prison.',
    tnd: 'TND',
    monopolyOwned: 'Full Set Owned',
    sellPropertyToBank: 'Sell Land to Bank',
    sellFor: 'Sell for',
    phoneApp: 'Phone',
    spotifyTitle: 'Spotify',
    connectSpotify: 'Connect Spotify',
    disconnectSpotify: 'Disconnect',
    spotifyConnected: 'Spotify Connected',
    spotifyPlaylists: 'Your Playlists',
    tunisiaPlaylists: 'Tunisia Radio',
    searchMusic: 'Search',
    searchPlaceholder: 'Search Spotify songs, playlists...',
    nowPlaying: 'Now Playing',
    oauthSetupHint: 'Add SPOTIFY_CLIENT_ID & SPOTIFY_CLIENT_SECRET in Settings > Secrets, and add this Callback URL in your Spotify Developer Dashboard:',
    callbackUrlLabel: 'Callback URL',
    copyUrl: 'Copy',
    copied: 'Copied!',
    premiumPlaybackHint: 'Full tracks stream directly via Spotify Premium Web Playback SDK.',
    noResults: 'No matching tracks found.',
    weatherTitle: 'Weather',
    timeOfDayTitle: 'Time of Day',
    autoMode: 'Auto (Region)',
    sunny: 'Sunbeams',
    sandstorm: 'Sandstorm',
    rainThunder: 'Rain & Thunder',
    foggy: 'Fog',
    dayTime: 'Day',
    sunsetTime: 'Sunset',
    nightTime: 'Night',
    settingsTitle: 'Settings',
    graphicsQuality: 'Graphics Quality',
    qualityHigh: 'High',
    qualityMedium: 'Balanced',
    qualityBattery: 'Battery Saver',
    musicVolume: 'Music',
    ambientVolume: 'Nature & City',
    sfxVolume: 'Game SFX',
    regionLabel: 'Region',
    regionDesert: 'Sahara Desert',
    regionCoast: 'Mediterranean Coast',
    regionHistoric: 'Historic Citadel',
    regionUrban: 'Tunisian City',
    tunisianHits: 'Full-Length Tunisia Tracks',
    spotifyLivePlayer: 'Spotify Player',
    pasteSpotifyLink: 'Paste Spotify song/playlist link...',
    loadLink: 'Load',
    instrumentalRadio: 'Ambient Radio',
    connectAccountBtn: 'Connect Spotify',
    addMySongs: 'Add Songs',
    mySongsTitle: 'Your Added Full Songs',
    fullTrackBadge: 'FULL',
    previewBadge: '30s',
    spotifyEmbedFullHint: 'Connect your Spotify Premium account to stream full tracks and playlists directly via Web Playback SDK.',
    likedSongs: 'Liked Songs',
    playPlaylist: 'Play All',
    spotifySdkActive: 'Web Playback SDK Active',
    spotifySdkConnecting: 'Starting Spotify Web Player...',
    spotifyFreeLimitation: 'Spotify Free API limitation: Spotify Web Playback SDK strictly requires Spotify Premium to stream full tracks in the browser.',
    spotifyMobileDrmHint: 'Supports Desktop & Android Chrome (Widevine DRM). iOS Safari blocks Spotify SDK DRM.',
    seekBackward15: '-15s',
    seekForward15: '+15s',
    spotifyPlaylistsResults: 'Spotify Playlists',
    localMatchTab: 'Local & AI',
    onlineRoomTab: 'Online + Voice',
    createRoom: 'Create Room',
    joinRoom: 'Join Room',
    roomCodeLabel: 'Room Code',
    roomCodePlaceholder: 'Enter code (e.g. TN4K9M)',
    copyInviteLink: 'Copy Invite Link',
    shareInvite: 'Share Invite',
    inviteCopied: 'Invite Copied!',
    waitingForHost: 'Waiting for host to launch the match...',
    waitingForFriendHint: 'Share the code or link below so your friend can join & talk live.',
    fillWithAI: 'Fill empty seats with AI',
    leaveRoom: 'Leave Room',
    launchOnlineMatch: 'Start Online Match',
    hostBadge: 'Host',
    voiceChatTitle: 'Live Voice Chat',
    micOn: 'Mic On',
    micOff: 'Start Mic',
    muteVoice: 'Mute',
    unmuteVoice: 'Unmute',
    voiceVolume: 'Voice Vol',
    speakerOn: 'Speaker',
    speakerMuted: 'Speaker Off',
    audioOutput: 'Output',
    speakingNow: 'Speaking',
    yourTurnBadge: 'Your Turn',
    waitingTurnOf: 'Turn:',
    micDeniedHint: 'Allow microphone permission in your phone browser settings to talk.',
    micNoDeviceHint: 'No microphone was detected on this device.',
    roomNotFoundMsg: 'Room code not found. Check the code and try again.',
    roomFullMsg: 'This room is already full.',
    roomStartedMsg: 'This match has already started.',
    needTwoPlayersMsg: 'Wait for a friend to join or enable Fill with AI.',
    liveConnected: 'Live',
    reconnecting: 'Reconnecting...',
    visitWorld3D: 'Enter 3D World',
    continueJourney: 'Continue',
    npcVoiceLabel: 'NPC Voices',
    voiceRegional: 'Regional',
    voiceMatchUi: 'App Lang',
    replayVoice: 'Speak',
    missionCompleted: 'Quest Complete!',
    exploreModeHint: 'Explore Mode — view the 3D scene freely',
    tap3dPropsHint: 'Tap glowing 3D items or use the button below',
    jailCellWaitHint: 'Officer locked the cell gate with keys!',
    speakModeHint: 'Voice:',
    voiceStudioTitle: 'Voice & Ambience Studio',
    recordedVoiceReady: 'Human Voice Recorded',
    subtitlesOnlyMode: 'Subtitles Only (No AI voice)',
    recordOrUploadVoice: 'Record / Upload',
    allSubtitlesToggle: 'AR / FR / EN',
  },
  fr: {
    appTitle: 'Monopoly Tunisie',
    appSubtitle: 'Villes, Dinars & Fortune Méditerranéenne',
    continueGame: 'Reprendre la partie',
    newGame: 'Nouvelle Partie',
    profiles: 'Profils Joueurs',
    howToPlay: 'Règles du Jeu',
    playersCount: 'Nombre de Joueurs',
    players: 'Joueurs',
    startGame: 'Lancer la Partie',
    human: 'Humain',
    aiBot: 'IA Intelligente',
    casual: 'Détente',
    strategist: 'Stratège',
    tycoon: 'Magnat',
    playerName: 'Nom du Joueur',
    chooseToken: 'Pion',
    language: 'Langue',
    soundOn: 'Son Activé',
    soundOff: 'Muet',
    turn: 'Tour',
    rollDice: 'Lancer les Dés',
    rolling: 'Lancer...',
    endTurn: 'Fin du Tour',
    buyProperty: 'Acheter',
    auction: 'Enchères',
    payBail: 'Payer 50 TND',
    useJailCard: 'Utiliser Carte Liberté',
    rollForDoubles: 'Tenter un Double',
    inJail: 'En Prison du Bardo',
    justVisiting: 'Simple Visite',
    freeParkingLottery: 'Loto Tunisien',
    lotteryJackpot: 'Cagnotte Loto',
    pickTicket: 'Tirez Votre Ticket Chance',
    lotterySubtitle: 'Empochez la cagnotte des taxes plus un bonus du Loto Tunisien !',
    youWon: 'Vous remportez',
    ownedBy: 'Propriétaire :',
    unowned: 'Disponible',
    mortgaged: 'Hypothéqué',
    price: 'Prix',
    rent: 'Loyer',
    baseRent: 'Loyer de base',
    colorSetBonus: 'Loyer doublé avec le groupe complet',
    shop: 'Boutique',
    shops: 'Boutiques',
    hotel: 'Hôtel',
    buildShop: 'Construire Boutique',
    buildHotel: 'Construire Hôtel',
    sellBuilding: 'Vendre Bâtiment',
    mortgage: 'Hypothéquer',
    unmortgage: 'Lever Hypothèque',
    portfolio: 'Biens',
    trade: 'Échanger',
    activity: 'Journal',
    cash: 'Solde',
    netWorth: 'Patrimoine',
    properties: 'Titres',
    close: 'Fermer',
    confirm: 'Confirmer',
    cancel: 'Annuler',
    bid: 'Enchérir',
    passBid: 'Passer',
    currentBid: 'Enchère Actuelle',
    leadingBidder: 'En tête',
    noBidsYet: 'Aucune offre',
    debtAlert: 'Fonds Insuffisants',
    raiseCashHint: 'Vendez des boutiques/hôtels ou hypothéquez pour réunir',
    payDebt: 'Payer',
    declareBankruptcy: 'Déclarer Faillite',
    gameOver: 'Partie Terminée',
    winsTheGame: 'remporte Monopoly Tunisie !',
    playAgain: 'Rejouer',
    backToMenu: 'Menu Principal',
    saveExit: 'Sauver & Menu',
    savedNotice: 'Sauvegardé',
    proposeTrade: 'Échanger & Vendre',
    selectPartner: 'Choisir un partenaire',
    yourOffer: 'Vous donnez',
    theirOffer: 'Vous recevez',
    cashOffer: 'Espèces (TND)',
    executeTrade: 'Valider l’Échange',
    noPropertiesOwned: 'Aucune propriété acquise.',
    rulesTitle: 'Comment jouer à Monopoly Tunisie',
    rulesList: [
      'Chaque joueur débute avec 1 500 TND. Lancez les dés sur les 40 cases de villes, gares et services tunisiens.',
      'Passez par Départ (Intilaq) pour recevoir 200 TND. Un double offre un tour supplémentaire — 3 doubles d’affilée mènent en prison !',
      'Achetez les terrains libres ou lancez une enchère. Possédez toute une couleur pour doubler le loyer et bâtir Boutiques (max 4) et Hôtels.',
      'Les taxes alimentent la Cagnotte du Loto Tunisien (case 20). Tombez dessus pour décrocher le jackpot et un ticket bonus !',
      'Touchez n’importe quelle case du plateau pour consulter son titre de propriété.',
    ],
    profilesTitle: 'Profils des Joueurs',
    createProfile: 'Nouveau Profil',
    gamesPlayed: 'Parties',
    wins: 'Victoires',
    bestWealth: 'Record',
    deedsBought: 'Titres',
    deleteProfile: 'Supprimer',
    profileOptional: 'Profil',
    noneGuest: 'Invité',
    zoomBoard: 'Zoomer',
    fitBoard: 'Vue Globale',
    tapSquareHint: 'Touchez une case pour voir les détails',
    goCollect: 'passe par Départ et reçoit 200 TND',
    taxPaid: 'paie une taxe de',
    rentPaid: 'paie un loyer de',
    boughtFor: 'achète',
    builtOn: 'améliore',
    bankruptLabel: 'Faillite',
    jailCards: 'Sortie Prison',
    doublesBonus: 'Double ! Rejouez.',
    threeDoublesJail: '3 doubles consécutifs ! Direction Prison du Bardo.',
    tnd: 'TND',
    monopolyOwned: 'Groupe Complet',
    sellPropertyToBank: 'Vendre à la Banque',
    sellFor: 'Vendre pour',
    phoneApp: 'Téléphone',
    spotifyTitle: 'Spotify',
    connectSpotify: 'Connecter Spotify',
    disconnectSpotify: 'Déconnecter',
    spotifyConnected: 'Spotify Connecté',
    spotifyPlaylists: 'Vos Playlists',
    tunisiaPlaylists: 'Radio Tunisie',
    searchMusic: 'Rechercher',
    searchPlaceholder: 'Titres, playlists Spotify...',
    nowPlaying: 'Lecture en cours',
    oauthSetupHint: 'Ajoutez SPOTIFY_CLIENT_ID et SPOTIFY_CLIENT_SECRET dans Secrets, puis ce Callback URL sur Spotify Developer :',
    callbackUrlLabel: 'URL de rappel',
    copyUrl: 'Copier',
    copied: 'Copié !',
    premiumPlaybackHint: 'Lecture intégrale via Spotify Premium Web Playback SDK.',
    noResults: 'Aucun titre trouvé.',
    weatherTitle: 'Météo',
    timeOfDayTitle: 'Moment',
    autoMode: 'Auto (Région)',
    sunny: 'Soleil',
    sandstorm: 'Tempête de sable',
    rainThunder: 'Pluie & Orage',
    foggy: 'Brouillard',
    dayTime: 'Jour',
    sunsetTime: 'Coucher',
    nightTime: 'Nuit',
    settingsTitle: 'Réglages',
    graphicsQuality: 'Qualité Graphique',
    qualityHigh: 'Élevée',
    qualityMedium: 'Équilibrée',
    qualityBattery: 'Éco Batterie',
    musicVolume: 'Musique',
    ambientVolume: 'Ambiance & Ville',
    sfxVolume: 'Effets Jeu',
    regionLabel: 'Région',
    regionDesert: 'Désert du Sahara',
    regionCoast: 'Côte Méditerranéenne',
    regionHistoric: 'Cité Historique',
    regionUrban: 'Métropole Tunisienne',
    tunisianHits: 'Titres Tunisiens Complets',
    spotifyLivePlayer: 'Lecteur Spotify',
    pasteSpotifyLink: 'Coller un lien Spotify...',
    loadLink: 'Charger',
    instrumentalRadio: 'Radio Ambiance',
    connectAccountBtn: 'Connecter Spotify',
    addMySongs: 'Ajouter Audio',
    mySongsTitle: 'Vos Titres Complets',
    fullTrackBadge: 'COMPLET',
    previewBadge: '30s',
    spotifyEmbedFullHint: 'Connectez votre compte Spotify Premium pour lire les titres complets et playlists via Web Playback SDK.',
    likedSongs: 'Titres Likés',
    playPlaylist: 'Tout Lire',
    spotifySdkActive: 'Web Playback SDK Actif',
    spotifySdkConnecting: 'Connexion lecteur Spotify...',
    spotifyFreeLimitation: 'Limitation API Spotify Free : Spotify Web Playback SDK exige un compte Spotify Premium pour lire des titres complets.',
    spotifyMobileDrmHint: 'Compatible PC et Android Chrome (DRM Widevine). Non pris en charge sur iOS Safari.',
    seekBackward15: '-15s',
    seekForward15: '+15s',
    spotifyPlaylistsResults: 'Playlists Spotify',
    localMatchTab: 'Local & IA',
    onlineRoomTab: 'En Ligne + Vocal',
    createRoom: 'Créer un Salon',
    joinRoom: 'Rejoindre',
    roomCodeLabel: 'Code du Salon',
    roomCodePlaceholder: 'Code (ex: TN4K9M)',
    copyInviteLink: 'Copier le Lien',
    shareInvite: 'Partager',
    inviteCopied: 'Lien Copié !',
    waitingForHost: 'En attente du lancement par l’hôte...',
    waitingForFriendHint: 'Partagez le code ou le lien pour jouer et parler en direct.',
    fillWithAI: 'Compléter avec l’IA',
    leaveRoom: 'Quitter le Salon',
    launchOnlineMatch: 'Lancer la Partie en Ligne',
    hostBadge: 'Hôte',
    voiceChatTitle: 'Chat Vocal en Direct',
    micOn: 'Micro Actif',
    micOff: 'Activer Micro',
    muteVoice: 'Muet',
    unmuteVoice: 'Réactiver',
    voiceVolume: 'Vol. Voix',
    speakerOn: 'Haut-parleur',
    speakerMuted: 'Son Coupé',
    audioOutput: 'Sortie',
    speakingNow: 'Parle',
    yourTurnBadge: 'À vous',
    waitingTurnOf: 'Tour :',
    micDeniedHint: 'Autorisez l’accès au microphone dans votre navigateur mobile pour parler.',
    micNoDeviceHint: 'Aucun microphone détecté sur cet appareil.',
    roomNotFoundMsg: 'Salon introuvable. Vérifiez le code.',
    roomFullMsg: 'Ce salon est déjà complet.',
    roomStartedMsg: 'La partie a déjà commencé.',
    needTwoPlayersMsg: 'Attendez un ami ou activez Compléter avec l’IA.',
    liveConnected: 'En direct',
    reconnecting: 'Reconnexion...',
    visitWorld3D: 'Visiter Monde 3D',
    continueJourney: 'Continuer',
    npcVoiceLabel: 'Voix PNJ',
    voiceRegional: 'Régionale',
    voiceMatchUi: 'Langue Jeu',
    replayVoice: 'Écouter',
    missionCompleted: 'Mission Accomplie !',
    exploreModeHint: 'Mode Découverte — explorez la scène 3D',
    tap3dPropsHint: 'Touchez les objets brillants en 3D ou le bouton',
    jailCellWaitHint: 'Le policier a fermé la cellule à clé !',
    speakModeHint: 'Voix :',
    voiceStudioTitle: 'Studio Voix & Ambiances',
    recordedVoiceReady: 'Voix Humaine Enregistrée',
    subtitlesOnlyMode: 'Sous-titres Uniquement (Sans IA)',
    recordOrUploadVoice: 'Enregistrer / Importer',
    allSubtitlesToggle: 'AR / FR / EN',
  },
  ar: {
    appTitle: 'مونوبولي تونس',
    appSubtitle: 'المدن التونسية والدينار والثروة',
    continueGame: 'مواصلة اللعبة المحفوظة',
    newGame: 'لعبة جديدة',
    profiles: 'ملفات اللاعبين',
    howToPlay: 'قواعد اللعب',
    playersCount: 'عدد اللاعبين',
    players: 'اللاعبون',
    startGame: 'ابدأ اللعب',
    human: 'لاعب بشري',
    aiBot: 'ذكاء اصطناعي',
    casual: 'عادي',
    strategist: 'استراتيجي',
    tycoon: 'خبير',
    playerName: 'اسم اللاعب',
    chooseToken: 'الرمز',
    language: 'اللغة',
    soundOn: 'الصوت مفعّل',
    soundOff: 'صامت',
    turn: 'الدور',
    rollDice: 'رمي النرد',
    rolling: 'جاري الرمي...',
    endTurn: 'إنهاء الدور',
    buyProperty: 'شراء',
    auction: 'مزاد علني',
    payBail: 'دفع كفالة 50 د.ت',
    useJailCard: 'بطاقة خروج مجاني',
    rollForDoubles: 'محاولة رمي متشابه',
    inJail: 'في سجن باردو',
    justVisiting: 'زيارة فقط',
    freeParkingLottery: 'اليانصيب التونسي',
    lotteryJackpot: 'صندوق اليانصيب',
    pickTicket: 'اسحب تذكرة الحظ',
    lotterySubtitle: 'اربح مجموع الضرائب المتجمع مع جائزة إضافية من اليانصيب التونسي!',
    youWon: 'لقد ربحت',
    ownedBy: 'المالك:',
    unowned: 'متاح للشراء',
    mortgaged: 'مرهون',
    price: 'السعر',
    rent: 'الإيجار',
    baseRent: 'الإيجار الأساسي',
    colorSetBonus: 'يتضاعف الإيجار عند امتلاك المجموعة كاملة',
    shop: 'محل',
    shops: 'محلات',
    hotel: 'نزل',
    buildShop: 'بناء محل',
    buildHotel: 'بناء نزل',
    sellBuilding: 'بيع بناء',
    mortgage: 'رهن',
    unmortgage: 'فك الرهن',
    portfolio: 'الممتلكات',
    trade: 'تبادل',
    activity: 'السجل',
    cash: 'الرصيد',
    netWorth: 'الثروة',
    properties: 'العقود',
    close: 'إغلاق',
    confirm: 'تأكيد',
    cancel: 'إلغاء',
    bid: 'مزايدة',
    passBid: 'انسحاب',
    currentBid: 'أعلى عرض',
    leadingBidder: 'المتصدر',
    noBidsYet: 'لا عروض بعد',
    debtAlert: 'رصيد غير كافٍ',
    raiseCashHint: 'قم ببيع المحلات أو رهن العقارات لتوفير',
    payDebt: 'دفع الآن',
    declareBankruptcy: 'إعلان الإفلاس',
    gameOver: 'انتهت اللعبة',
    winsTheGame: 'فاز بلعبة مونوبولي تونس!',
    playAgain: 'العب مجدداً',
    backToMenu: 'القائمة الرئيسية',
    saveExit: 'حفظ وخروج',
    savedNotice: 'تم الحفظ',
    proposeTrade: 'بيع وتبادل العقارات',
    selectPartner: 'اختر اللاعب للتبادل',
    yourOffer: 'تقدّم',
    theirOffer: 'تستلم',
    cashOffer: 'نقداً (د.ت)',
    executeTrade: 'إتمام التبادل',
    noPropertiesOwned: 'لا توجد ممتلكات بعد.',
    rulesTitle: 'قواعد لعبة مونوبولي تونس',
    rulesList: [
      'يبدأ كل لاعب برصيد 1500 دينار تونسي. ارمِ النرد للتنقل عبر 40 خانة من المدن والمحطات والشركات التونسية.',
      'عند المرور بنقطة الانطلاق تحصل على 200 دينار. الرقم المتشابه يمنحك دوراً إضافياً، لكن 3 مرات متتالية تنقلك إلى السجن.',
      'اشترِ الأراضي غير المملوكة أو شارك في المزاد. امتلك كامل المجموعة اللونية لمضاعفة الإيجار وبناء المحلات والنزل.',
      'تُجمع الضرائب في صندوق اليانصيب التونسي بالخانة 20. توقف هناك لربح الصندوق وسحب تذكرة حظ إضافية!',
      'اضغط على أي خانة في الرقعة في أي وقت لعرض تفاصيلها وإيجاراتها.',
    ],
    profilesTitle: 'ملفات اللاعبين',
    createProfile: 'إضافة ملف',
    gamesPlayed: 'المباريات',
    wins: 'الانتصارات',
    bestWealth: 'أعلى ثروة',
    deedsBought: 'العقارات',
    deleteProfile: 'حذف',
    profileOptional: 'الملف',
    noneGuest: 'ضيف',
    zoomBoard: 'تكبير الرقعة',
    fitBoard: 'عرض كامل',
    tapSquareHint: 'اضغط على أي خانة لعرض التفاصيل',
    goCollect: 'مر بنقطة الانطلاق وحصل على 200 د.ت',
    taxPaid: 'دفع ضريبة قدرها',
    rentPaid: 'دفع إيجاراً قدره',
    boughtFor: 'اشترى',
    builtOn: 'طوّر',
    bankruptLabel: 'مفلس',
    jailCards: 'خروج مجاني',
    doublesBonus: 'رقمان متشابهان! العب مجدداً.',
    threeDoublesJail: '3 مرات متشابهة! إلى سجن باردو.',
    tnd: 'د.ت',
    monopolyOwned: 'مجموعة مكتملة',
    sellPropertyToBank: 'بيع الأرض للبنك',
    sellFor: 'بيع مقابل',
    phoneApp: 'الهاتف',
    spotifyTitle: 'سبوتيفاي',
    connectSpotify: 'ربط حساب Spotify',
    disconnectSpotify: 'تسجيل الخروج',
    spotifyConnected: 'حساب Spotify متصل',
    spotifyPlaylists: 'قوائم التشغيل الخاصة بك',
    tunisiaPlaylists: 'إذاعة تونس',
    searchMusic: 'بحث',
    searchPlaceholder: 'ابحث عن أغنية أو قائمة Spotify...',
    nowPlaying: 'يعمل الآن',
    oauthSetupHint: 'أضف SPOTIFY_CLIENT_ID و SPOTIFY_CLIENT_SECRET في Settings > Secrets ثم أضف رابط الاستدعاء التالي في Spotify Developer:',
    callbackUrlLabel: 'رابط الاستدعاء',
    copyUrl: 'نسخ',
    copied: 'تم النسخ!',
    premiumPlaybackHint: 'بث الأغاني الكاملة مباشرة عبر Spotify Premium Web Playback SDK.',
    noResults: 'لم يتم العثور على نتائج.',
    weatherTitle: 'الطقس',
    timeOfDayTitle: 'الوقت',
    autoMode: 'تلقائي (حسب المنطقة)',
    sunny: 'أشعة الشمس',
    sandstorm: 'عاصفة رملية',
    rainThunder: 'مطر ورعد وبرق',
    foggy: 'ضباب',
    dayTime: 'النهار',
    sunsetTime: 'الغروب',
    nightTime: 'الليل',
    settingsTitle: 'الإعدادات',
    graphicsQuality: 'جودة الرسومات',
    qualityHigh: 'عالية',
    qualityMedium: 'متوازنة',
    qualityBattery: 'توفير البطارية',
    musicVolume: 'الموسيقى',
    ambientVolume: 'أصوات البيئة',
    sfxVolume: 'أصوات اللعبة',
    regionLabel: 'المنطقة',
    regionDesert: 'الصحراء الكبرى',
    regionCoast: 'الساحل المتوسطي',
    regionHistoric: 'المعالم التاريخية',
    regionUrban: 'المدينة الحديثة',
    tunisianHits: 'أغاني كاملة (بدون مقتطفات)',
    spotifyLivePlayer: 'مشغّل Spotify',
    pasteSpotifyLink: 'ألصق رابط أغنية أو قائمة Spotify...',
    loadLink: 'تشغيل',
    instrumentalRadio: 'موسيقى الأجواء',
    connectAccountBtn: 'ربط Spotify (OAuth)',
    addMySongs: 'أضف أغاني',
    mySongsTitle: 'أغانيك الكاملة المضافة',
    fullTrackBadge: 'كاملة',
    previewBadge: '30ث',
    spotifyEmbedFullHint: 'اربط حسابك Spotify Premium لتشغيل الأغاني والقوائم كاملة عبر Web Playback SDK.',
    likedSongs: 'الأغاني المفضلة',
    playPlaylist: 'تشغيل القائمة',
    spotifySdkActive: 'مشغّل Web Playback SDK نشط',
    spotifySdkConnecting: 'جاري تشغيل مشغّل Spotify...',
    spotifyFreeLimitation: 'قيد حساب Spotify المجاني: يشترط نظام Spotify Web Playback SDK حساب Spotify Premium لتشغيل الأغاني الكاملة في المتصفح.',
    spotifyMobileDrmHint: 'يعمل على الحاسوب ومتصفح Chrome في Android (Widevine DRM). متصفح Safari على iOS لا يدعم DRM.',
    seekBackward15: '-15ث',
    seekForward15: '+15ث',
    spotifyPlaylistsResults: 'قوائم Spotify',
    localMatchTab: 'محلي + ذكاء اصطناعي',
    onlineRoomTab: 'أونلاين + محادثة صوتية',
    createRoom: 'إنشاء غرفة',
    joinRoom: 'انضمام لغرفة',
    roomCodeLabel: 'كود الغرفة',
    roomCodePlaceholder: 'أدخل الكود (مثل TN4K9M)',
    copyInviteLink: 'نسخ رابط الدعوة',
    shareInvite: 'مشاركة الدعوة',
    inviteCopied: 'تم نسخ الرابط!',
    waitingForHost: 'بانتظار صاحب الغرفة لبدء اللعب...',
    waitingForFriendHint: 'شارك الكود أو الرابط مع صديقك لينضم ويتحدث معك بالصوت مباشرة.',
    fillWithAI: 'ملء المقاعد الفارغة بالذكاء الاصطناعي',
    leaveRoom: 'مغادرة الغرفة',
    launchOnlineMatch: 'بدء المباراة أونلاين',
    hostBadge: 'المضيف',
    voiceChatTitle: 'المحادثة الصوتية المباشرة',
    micOn: 'المايك يعمل',
    micOff: 'تشغيل المايك',
    muteVoice: 'كتم',
    unmuteVoice: 'إلغاء الكتم',
    voiceVolume: 'صوت اللاعبين',
    speakerOn: 'السماعة',
    speakerMuted: 'السماعة صامتة',
    audioOutput: 'جهاز الصوت',
    speakingNow: 'يتحدث الآن',
    yourTurnBadge: 'دورك الآن',
    waitingTurnOf: 'الدور لـ:',
    micDeniedHint: 'يرجى السماح بصلاحية الميكروفون في متصفح الهاتف للتحدث مع صديقك.',
    micNoDeviceHint: 'لم يتم العثور على ميكروفون في هذا الجهاز.',
    roomNotFoundMsg: 'الغرفة غير موجودة. تأكد من الكود وحاول مجدداً.',
    roomFullMsg: 'الغرفة ممتلئة بالفعل.',
    roomStartedMsg: 'المباراة قد بدأت بالفعل في هذه الغرفة.',
    needTwoPlayersMsg: 'انتظر انضمام صديقك أو فعّل ملء المقاعد بالذكاء الاصطناعي.',
    liveConnected: 'متصل',
    reconnecting: 'جاري إعادة الاتصال...',
    visitWorld3D: 'ادخل عالم الخانة ثلاثي الأبعاد',
    continueJourney: 'متابعة اللعب',
    npcVoiceLabel: 'أصوات الشخصيات',
    voiceRegional: 'تونسية / أصلية',
    voiceMatchUi: 'لغة اللعبة',
    replayVoice: 'استماع',
    missionCompleted: 'تمّت المهمة بنجاح!',
    exploreModeHint: 'جولة استكشافية ثلاثية الأبعاد للخانة',
    tap3dPropsHint: 'انقر على العناصر المضيئة في المشهد أو استعمل الزر',
    jailCellWaitHint: 'أغلق الشرطي باب الزنزانة بالمفاتيح!',
    speakModeHint: 'الصوت:',
    voiceStudioTitle: 'استوديو الأصوات والأجواء الحقيقية',
    recordedVoiceReady: 'صوت بشري مسجّل',
    subtitlesOnlyMode: 'ترجمة نصية فقط (بدون صوت آلي)',
    recordOrUploadVoice: 'تسجيل / رفع صوت',
    allSubtitlesToggle: 'عربي / فرنسي / إنجليزي',
  },
};
