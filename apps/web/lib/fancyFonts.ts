export type FontStyle = {
  name: string;
  upper: string;
  lower: string;
  digits?: string;
};

export type TextDecorator = {
  name: string;
  apply: (text: string) => string;
};

// 32+ Font Styles
export const FONT_STYLES: FontStyle[] = [
  { name: 'Bold', upper: '𝐀𝐁𝐂𝐃𝐄𝐅𝐆𝐇𝐈𝐉𝐊𝐋𝐌𝐍𝐎𝐏𝐐𝐑𝐒𝐓𝐔𝐕𝐖𝐗𝐘𝐙', lower: '𝐚𝐛𝐜𝐝𝐞𝐟𝐠𝐡𝐢𝐣𝐤𝐥𝐦𝐧𝐨𝐩𝐪𝐫𝐬𝐭𝐮𝐯𝐰𝐱𝐲𝐳', digits: '𝟎𝟏𝟐𝟑𝟒𝟓𝟔𝟕𝟖𝟗' },
  { name: 'Italic', upper: '𝘈𝘉𝘊𝘋𝘌𝘍𝘎𝘏𝘐𝘑𝘒𝘓𝘔𝘕𝘖𝘗𝘘𝘙𝘚𝘛𝘜𝘝𝘞𝘟𝘠𝘡', lower: '𝘢𝘣𝘤𝘥𝘦𝘧𝘨𝘩𝘪𝘫𝘬𝘭𝘮𝘯𝘰𝘱𝘲𝘳𝘴𝘵𝘶𝘷𝘸𝘹𝘺𝘻' },
  { name: 'Bold Italic', upper: '𝘼𝘽𝘾𝘿𝙀𝙁𝙂𝙃𝙄𝙅𝙆𝙇𝙈𝙉𝙊𝙋𝙌𝙍𝙎𝙏𝙐𝙑𝙒𝙓𝙔𝙕', lower: '𝙖𝙗𝙘𝙙𝙚𝙛𝙜𝙝𝙞𝙟𝙠𝙡𝙢𝙣𝙤𝙥𝙦𝙧𝙨𝙩𝙪𝙫𝙬𝙭𝙮𝙯' },
  { name: 'Script', upper: '𝒜ℬ𝒞𝒟ℰℱ𝒢ℋℐ𝒥𝒦ℒℳ𝒩𝒪𝒫𝒬ℛ𝒮𝒯𝒰𝒱𝒲𝒳𝒴𝒵', lower: '𝒶𝒷𝒸𝒹ℯ𝒻ℊ𝒽𝒾𝒿𝓀𝓁𝓂𝓃ℴ𝓅𝓆𝓇𝓈𝓉𝓊𝓋𝓌𝓍𝓎𝓏' },
  { name: 'Bold Script', upper: '𝓐𝓑𝓒𝓓𝓔𝓕𝓖𝓗𝓘𝓙𝓚𝓛𝓜𝓝𝓞𝓟𝓠𝓡𝓢𝓣𝓤𝓥𝓦𝓧𝓨𝓩', lower: '𝓪𝓫𝓬𝓭𝓮𝓯𝓰𝓱𝓲𝓳𝓴𝓵𝓶𝓷𝓸𝓹𝓺𝓻𝓼𝓽𝓾𝓿𝔀𝔁𝔂𝔃' },
  { name: 'Double Struck', upper: '𝔸𝔹ℂ𝔻𝔼𝔽𝔾ℍ𝕀𝕁𝕂𝕃𝕄ℕ𝕆ℙℚℝ𝕊𝕋𝕌𝕍𝕎𝕏𝕐ℤ', lower: '𝕒𝕓𝕔𝕕𝕖𝕗𝕘𝕙𝕚𝕛𝕜𝕝𝕞𝕟𝕠𝕡𝕢𝕣𝕤𝕥𝕦𝕧𝕨𝕩𝕪𝕫', digits: '𝟘𝟙𝟚𝟛𝟜𝟝𝟞𝟟𝟠𝟡' },
  { name: 'Fraktur', upper: '𝔄𝔅ℭ𝔇𝔈𝔉𝔊ℌℑ𝔍𝔎𝔏𝔐𝔑𝔒𝔓𝔔ℜ𝔖𝔗𝔘𝔙𝔚𝔛𝔜ℨ', lower: '𝔞𝔟𝔠𝔡𝔢𝔣𝔤𝔥𝔦𝔧𝔨𝔩𝔪𝔫𝔬𝔭𝔮𝔯𝔰𝔱𝔲𝔳𝔴𝔵𝔶𝔷' },
  { name: 'Bold Fraktur', upper: '𝕬𝕭𝕮𝕯𝕰𝕱𝕲𝕳𝕴𝕵𝕶𝕷𝕸𝕹𝕺𝕻𝕼𝕽𝕾𝕿𝖀𝖁𝖂𝖃𝖄𝖅', lower: '𝖆𝖇𝖈𝖉𝖊𝖋𝖌𝖍𝖎𝖏𝖐𝖑𝖒𝖓𝖔𝖕𝖖𝖗𝖘𝖙𝖚𝖛𝖜𝖝𝖞𝖟' },
  { name: 'Sans', upper: '𝖠𝖡𝖢𝖣𝖤𝖥𝖦𝖧𝖨𝖩𝖪𝖫𝖬𝖭𝖮𝖯𝖰𝖱𝖲𝖳𝖴𝖵𝖶𝖷𝖸𝖹', lower: '𝖺𝖻𝖼𝖽𝖾𝖿𝗀𝗁𝗂𝗃𝗄𝗅𝗆𝗇𝗈𝗉𝗊𝗋𝗌𝗍𝗎𝗏𝗐𝗑𝗒𝗓', digits: '𝟢𝟣𝟤𝟥𝟦𝟧𝟨𝟩𝟪𝟫' },
  { name: 'Sans Bold', upper: '𝗔𝗕𝗖𝗗𝗘𝗙𝗚𝗛𝗜𝗝𝗞𝗟𝗠𝗡𝗢𝗣𝗤𝗥𝗦𝗧𝗨𝗩𝗪𝗫𝗬𝗭', lower: '𝗮𝗯𝗰𝗱𝗲𝗳𝗴𝗵𝗶𝗷𝗸𝗹𝗺𝗻𝗼𝗽𝗾𝗿𝘀𝘁𝘂𝘃𝘄𝘅𝘆𝘇', digits: '𝟬𝟭𝟮𝟯𝟰𝟱𝟲𝟳𝟴𝟵' },
  { name: 'Monospace', upper: '𝙰𝙱𝙲𝙳𝙴𝙵𝙶𝙷𝙸𝙹𝙺𝙻𝙼𝙽𝙾𝙿𝚀𝚁𝚂𝚃𝚄𝚅𝚆𝚇𝚈𝚉', lower: '𝚊𝚋𝚌𝚍𝚎𝚏𝚐𝚑𝚒𝚓𝚔𝚕𝚖𝚗𝚘𝚙𝚚𝚛𝚜𝚝𝚞𝚟𝚠𝚡𝚢𝚣', digits: '𝟶𝟷𝟸𝟹𝟺𝟻𝟼𝟽𝟾𝟿' },
  { name: 'Small Caps', upper: 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ', lower: 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ' },
  { name: 'Circles', upper: 'ⒶⒷⒸⒹⒺⒻⒼⒽⒾⒿⓀⓁⓂⓃⓄⓅⓆⓇⓈⓉⓊⓋⓌⓍⓎⓏ', lower: 'ⓐⓑⓒⓓⓔⓕⓖⓗⓘⓙⓚⓛⓜⓝⓞⓟⓠⓡⓢⓣⓤⓥⓦⓧⓨⓩ', digits: '⓪①②③④⑤⑥⑦⑧⑨' },
  { name: 'Negative Circles', upper: '🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩', lower: '🅐🅑🅒🅓🅔🅕🅖🅗🅘🅙🅚🅛🅜🅝🅞🅟🅠🅡🅢🅣🅤🅥🅦🅧🅨🅩', digits: '⓿❶❷❸❹❺❻❼❽❾' },
  { name: 'Squares', upper: '🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉', lower: '🄰🄱🄲🄳🄴🄵🄶🄷🄸🄹🄺🄻🄼🄽🄾🄿🅀🅁🅂🅃🅄🅅🅆🅇🅈🅉' },
  { name: 'Negative Squares', upper: '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉', lower: '🅰🅱🅲🅳🅴🅵🅶🅷🅸🅹🅺🅻🅼🅽🅾🅿🆀🆁🆂🆃🆄🆅🆆🆇🆈🆉' },
  { name: 'Parentheses', upper: '⒜⒝⒞⒟⒠⒡⒢⒣⒤⒥⒦⒧⒨⒩⒪⒫⒬⒭⒮⒯⒰⒱⒲⒳⒴⒵', lower: '⒜⒝⒞⒟⒠⒡⒢⒣⒤⒥⒦⒧⒨⒩⒪⒫⒬⒭⒮⒯⒰⒱⒲⒳⒴⒵' },
  { name: 'Upside Down', upper: '∀ꓭƆᗡƎℲ⅁HIſꓘ˥WNOԀΌᴚS┴∩ΛMX⅄Z', lower: 'ɐqɔpǝɟƃɥᴉɾʞlɯuodbɹsʇnʌʍxʎz', digits: '0ƖᄅƐㄣϛ9ㄥ86' },
  { name: 'Squiggly', upper: 'ᏗᏰፈᎴᏋᎦᎶᏂᎥᏠᏦᏝᎷᏁᎧᎮᏇᏒᏕᏖᏬᏉᏇጀᎩፚ', lower: 'ᏗᏰፈᎴᏋᎦᎶᏂᎥᏠᏦᏝᎷᏁᎧᎮᏇᏒᏕᏖᏬᏉᏇጀᎩፚ' },
  { name: 'Asian Gaming', upper: '卂乃匚刀乇下厶卄工丁长乚从几口尸㔿尺丂丅凵リ山乂丫乙', lower: '卂乃匚刀乇下厶卄工丁长乚从几口尸㔿尺丂丅凵リ山乂丫乙' },
  { name: 'Vaporwave', upper: 'ＡＢＣＤＥＦＧＨＩＪＫＬＭＮＯＰＱＲＳＴＵＶＷＸＹＺ', lower: 'ａｂｃｄｅｆｇｈｉｊｋｌｍｎｏｐｑｒｓｔｕｖｗｘｙｚ', digits: '０１２３４５６７８９' },
  { name: 'Currency', upper: '₳฿₵ĐɆ₣₲ⱧłJ₭Ⱡ₥₦Ø₱QⱤ₴₮ɄV₩ӾɎⱫ', lower: '₳฿₵ĐɆ₣₲ⱧłJ₭Ⱡ₥₦Ø₱QⱤ₴₮ɄV₩ӾɎⱫ' },
  { name: 'Greek Style', upper: 'ΑΒ¢DΣFGΉIJKᄂMПӨPQЯƧƬЦVЩXYZ', lower: 'αв¢∂єfgнιנкℓмησρqяѕтυνωχуz' },
  { name: 'Runes', upper: 'ค๒ς๔єŦﻮђเןкl๓ภ๏קợгรtยvฬאץz', lower: 'ค๒ς๔єŦﻮђเןкl๓ภ๏קợгรtยvฬאץz' },
  { name: 'Bent', upper: 'ąҍçժҽƒցհìʝҟӀʍղօքզɾʂէմѵա×վՀ', lower: 'ąҍçժҽƒցհìʝҟӀʍղօքզɾʂէմѵա×վՀ' },
  { name: 'Wavy', upper: 'ǟɮƈɖɛʄɢɦɨʝӄʟʍռօքզʀֆȶʊʋաӼʏʐ', lower: 'ǟɮƈɖɛʄɢɦɨʝӄʟʍռօքզʀֆȶʊʋաӼʏʐ' },
  { name: 'Tiny', upper: 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ', lower: 'ᵃᵇᶜᵈᵉᶠᵍʰⁱʲᵏˡᵐⁿᵒᵖqʳˢᵗᵘᵛʷˣʸᶻ', digits: '⁰¹²³⁴⁵⁶⁷⁸⁹' },
  { name: 'Subscript', upper: 'ₐBCDₑFGₕᵢⱼₖₗₘₙₒₚQᵣₛₜᵤᵥWₓYZ', lower: 'ₐbcdₑfgₕᵢⱼₖₗₘₙₒₚqᵣₛₜᵤᵥwₓyz', digits: '₀₁₂₃₄₅₆₇₈₉' },
  { name: 'Russian Style', upper: 'ДБҀDЄFБНІЈКLМЙФРQЯЅТЦVЩЖЧZ', lower: 'дбҀdєfбніјкlмйфрqяѕтцvщжчz' },
  { name: 'Tribal', upper: 'ꁲꋰꀯꂠꑀꄘꁅꁝ꒐꒻ꀘ꒒ꂵꋊꄱꉣꆰꋪꑄ꓅ꐇꃴꅐꇒꐟꁴ', lower: 'ꁲꋰꀯꂠꑀꄘꁅꁝ꒐꒻ꀘ꒒ꂵꋊꄱꉣꆰꋪꑄ꓅ꐇꃴꅐꇒꐟꁴ' },
];

// Character overlays
export const LETTER_DECORATORS: TextDecorator[] = [
  { name: 'Slash Through', apply: (t) => Array.from(t).map((c) => c + '\u0336').join('') },
  { name: 'Double Underline', apply: (t) => Array.from(t).map((c) => c + '\u0333').join('') },
  { name: 'Overline', apply: (t) => Array.from(t).map((c) => c + '\u0305').join('') },
  { name: 'Strikethrough', apply: (t) => Array.from(t).map((c) => c + '\u0335').join('') },
  { name: 'Wavy Above', apply: (t) => Array.from(t).map((c) => c + '\u0303').join('') },
  { name: 'Dots Above', apply: (t) => Array.from(t).map((c) => c + '\u0308').join('') },
  { name: 'Lightning Join', apply: (t) => Array.from(t).join('⚡') },
  { name: 'Star Join', apply: (t) => Array.from(t).join('★') },
  { name: 'Dot Join', apply: (t) => Array.from(t).join('•') },
  { name: 'Wing Join', apply: (t) => Array.from(t).join('彡') },
  { name: 'Cross Join', apply: (t) => Array.from(t).join('×') },
  { name: 'Wide Spaced', apply: (t) => Array.from(t).join(' ') },
];

// Gaming decorations — SIRF Unicode, koi emoji nahi
export const GAME_DECORATIONS = [
  { name: 'Crown', prefix: '♛', suffix: '♛' },
  { name: 'Royal', prefix: '♕', suffix: '♕' },
  { name: 'Skull', prefix: '☠', suffix: '☠' },
  { name: 'Star', prefix: '★', suffix: '★' },
  { name: 'Wings', prefix: '꧁', suffix: '꧂' },
  { name: 'Dragon', prefix: '༒', suffix: '༒' },
  { name: 'Ninja', prefix: '么', suffix: '么' },
  { name: 'Warrior', prefix: '⚔', suffix: '⚔' },
  { name: 'Shadow', prefix: '彡', suffix: '彡' },
  { name: 'Hunter', prefix: '乂', suffix: '乂' },
  { name: 'Devil', prefix: 'メ', suffix: 'メ' },
  { name: 'Elite', prefix: '『', suffix: '』' },
  { name: 'Pro', prefix: '【', suffix: '】' },
  { name: 'Legend', prefix: '《', suffix: '》' },
  { name: 'Dark', prefix: '◥', suffix: '◤' },
  { name: 'Light', prefix: '◤', suffix: '◥' },
  { name: 'Diamond', prefix: '◆', suffix: '◆' },
  { name: 'Royal Star', prefix: '✧', suffix: '✧' },
  { name: 'Flame', prefix: '༺', suffix: '༻' },
  { name: 'Ghost', prefix: '۝', suffix: '۝' },
  { name: 'Lightning', prefix: 'ϟ', suffix: 'ϟ' },
  { name: 'Cross', prefix: '✞', suffix: '✞' },
  { name: 'Heart', prefix: '♡', suffix: '♡' },
  { name: 'Music', prefix: '♪', suffix: '♪' },
  { name: 'Flower', prefix: '❀', suffix: '❀' },
  { name: 'Sparkle', prefix: '✦', suffix: '✦' },
  { name: 'Arrow', prefix: '➳', suffix: '➳' },
  { name: 'Triangle', prefix: '◢', suffix: '◣' },
  { name: 'Bracket', prefix: '〖', suffix: '〗' },
  { name: 'Double Bracket', prefix: '〘', suffix: '〙' },
  { name: 'Japanese', prefix: '乛', suffix: '乛' },
  { name: 'Samurai', prefix: '⚡', suffix: '⚡' },
  { name: 'Ace', prefix: '♠', suffix: '♠' },
  { name: 'Club', prefix: '♣', suffix: '♣' },
  { name: 'Spade', prefix: '♤', suffix: '♤' },
  { name: 'Moon', prefix: '☾', suffix: '☽' },
  { name: 'Sun', prefix: '☀', suffix: '☀' },
  { name: 'Infinity', prefix: '∞', suffix: '∞' },
  { name: 'Circle', prefix: '◉', suffix: '◉' },
  { name: 'Square', prefix: '▣', suffix: '▣' },
  { name: 'Diamond Star', prefix: '✵', suffix: '✵' },
  { name: 'Special', prefix: '۞', suffix: '۞' },
  { name: 'Ornament', prefix: '༄', suffix: '༄' },
  { name: 'Floral', prefix: 'ꕥ', suffix: 'ꕥ' },
  { name: 'Double Star', prefix: '✪', suffix: '✪' },
  { name: 'Target', prefix: '◎', suffix: '◎' },
  { name: 'Decorative', prefix: '乂', suffix: '彡' },
  { name: 'Champion', prefix: '♛', suffix: '⚔' },
  { name: 'Sniper', prefix: '▄︻デ', suffix: '══━一' },
  { name: 'Pro Clan', prefix: '꧁༒☬', suffix: '☬༒꧂' },
  { name: 'Star Frame', prefix: '★彡[', suffix: ']彡★' },
  { name: 'Toxic', prefix: '☣', suffix: '☣' },
  { name: 'Smile', prefix: '×͜×', suffix: '×͜×' },
];

// Emoji hatao — gaming names ke liye
export function stripEmoji(text: string): string {
  return text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}\u{1F100}-\u{1F1FF}\u{1F200}-\u{1F2FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}]/gu,
    '',
  ).trim();
}

// Font conversion
export function convertFont(text: string, style: FontStyle): string {
  const upper = Array.from(style.upper);
  const lower = Array.from(style.lower);
  const digits = Array.from(style.digits || '');

  return Array.from(text).map((char) => {
    const uIdx = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(char);
    if (uIdx !== -1) return upper[uIdx] || char;
    const lIdx = 'abcdefghijklmnopqrstuvwxyz'.indexOf(char);
    if (lIdx !== -1) return lower[lIdx] || char;
    const dIdx = '0123456789'.indexOf(char);
    if (dIdx !== -1) return digits[dIdx] || char;
    return char;
  }).join('');
}

export const textTools = {
  reverse: (text: string) => Array.from(text).reverse().join(''),
  alternatingCase: (text: string) =>
    Array.from(text).map((c, i) => (i % 2 === 0 ? c.toUpperCase() : c.toLowerCase())).join(''),
  stretchArabic: (text: string) => text.replace(/([بتثجحخسشصضطظعغفقكلمنهيئ])/g, '$1ـ'),
};

// Sab fonts generate karo
export function generateFontStyles(text: string): { name: string; value: string }[] {
  if (!text.trim()) return [];
  return FONT_STYLES.map((style) => ({
    name: style.name,
    value: style.name === 'Upside Down'
      ? textTools.reverse(convertFont(text, style))
      : convertFont(text, style),
  }));
}

// Decorated styles
export function generateDecoratedStyles(text: string): { name: string; value: string }[] {
  if (!text.trim()) return [];
  return LETTER_DECORATORS.map((d) => ({ name: d.name, value: d.apply(text) }));
}

// Gaming names — emoji-free
export function generateGamingStyles(
  text: string,
  limit = 100,
): { name: string; value: string }[] {
  const clean = stripEmoji(text.trim());
  if (!clean) return [];

  const results: { name: string; value: string }[] = [];

  // Pehle 15 fonts, phir 50 decorations — total 65
  for (let i = 0; i < Math.min(15, FONT_STYLES.length); i++) {
    const font = FONT_STYLES[i];
    const converted = font.name === 'Upside Down'
      ? textTools.reverse(convertFont(clean, font))
      : convertFont(clean, font);
    results.push({ name: `Font: ${font.name}`, value: converted });
    if (results.length >= limit) return results;
  }

  for (const deco of GAME_DECORATIONS) {
    const value = stripEmoji(`${deco.prefix}${clean}${deco.suffix}`);
    results.push({ name: deco.name, value });
    if (results.length >= limit) return results;
  }

  return results;
}

// Instagram bio — fonts + decorators
export function generateBioStyles(text: string): { name: string; value: string }[] {
  if (!text.trim()) return [];
  const fonts = FONT_STYLES.slice(0, 20).map((s) => ({
    name: s.name,
    value: s.name === 'Upside Down'
      ? textTools.reverse(convertFont(text, s))
      : convertFont(text, s),
  }));
  const decos = LETTER_DECORATORS.map((d) => ({ name: d.name, value: d.apply(text) }));
  return [...fonts, ...decos];
}

// Symbols collection — categories
export const SYMBOL_CATEGORIES = [
  {
    name: 'Stars',
    symbols: '★ ☆ ✦ ✧ ✩ ✪ ✫ ✬ ✭ ✮ ✯ ✰ ⭐ 🌟 💫 ⚝ ✨ ⚡'.split(' '),
  },
  {
    name: 'Hearts',
    symbols: '♡ ♥ ❤ ❥ ❣ ❦ ❧ 💕 💖 💗 💘 💙 💚 💛 💜 💝 💞 💟'.split(' '),
  },
  {
    name: 'Crowns',
    symbols: '♔ ♕ ♖ ♗ ♘ ♙ ♚ ♛ ♜ ♝ ♞ ♟'.split(' '),
  },
  {
    name: 'Arrows',
    symbols: '← ↑ → ↓ ↔ ↕ ⇐ ⇑ ⇒ ⇓ ⇔ ⇕ ➤ ➜ ➝ ➞ ➟ ➠ ➡ ➢ ➣ ➤ ➥ ➦ ➧ ➨ ➩ ➪ ➫ ➬ ➭ ➮ ➯'.split(' '),
  },
  {
    name: 'Decorations',
    symbols: '❀ ✿ ❁ ❃ ❋ ❊ ❉ ✾ ✽ ✼ ✻ ✺ ✹ ✸ ✷ ✶ ✵ ✴ ✳ ✲ ✱ ✰ ✯ ✮ ✭ ✬ ✫ ✪ ✩ ✧ ✦ ✥ ✤ ✣ ✢'.split(' '),
  },
  {
    name: 'Circles',
    symbols: '◉ ○ ◯ ◌ ◍ ◎ ● ◐ ◑ ◒ ◓ ◔ ◕ ◖ ◗ ◘ ◙ ◚ ◛ ◜ ◝ ◞ ◟'.split(' '),
  },
  {
    name: 'Squares',
    symbols: '■ □ ▢ ▣ ▤ ▥ ▦ ▧ ▨ ▩ ▪ ▫ ◘ ◙ ◚ ◛'.split(' '),
  },
  {
    name: 'Special',
    symbols: '∞ ☯ ☮ ☸ ☪ ☫ ☬ ☭ ☮ ☯ ✡ ✢ ✣ ✤ ✥ ✦ ✧ ✨ ✩ ✪ ✫ ✬ ✭ ✮ ✯ ✰'.split(' '),
  },
];