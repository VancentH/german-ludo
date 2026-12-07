import { sanitizeName, type Note, type Seat } from './game/types'

export type Lang = 'zh-TW' | 'en'

const en = {
  title: 'German Ludo',
  subtitle: 'The four-color cross race',
  meta: 'Play German Ludo in the browser: hot-seat, or against the computer.',
  language: 'Language',
  howToPlay: 'How to play',
  rules: 'Rules',
  newGame: 'New game',
  backToGame: 'Back to the game',
  close: 'Close',
  setupTitle: 'New game setup',
  nameLabel: 'Name',
  abandonAsk: 'Abandon this game?',
  abandonYes: 'Abandon',
  abandonNo: 'Keep playing',
  soundOn: 'Sound',
  soundMuted: 'Muted',
  keyHint: 'Press Space or Enter to roll. Esc closes dialogs.',
  yourTurnLabel: 'Your turn',
  openSeat: 'Open seat',
  dieShowing: 'Roll the die, showing {n}',
  playerCount: 'Players',
  humansHint: 'One person can play alone. Set everyone else to the computer.',
  twoHint: 'Two players sit opposite each other: cat and dog.',
  human: 'Person',
  computer: 'Computer',
  namePh: 'Optional',
  startGame: 'Start',
  color0: 'Cat',
  color1: 'Bear',
  color2: 'Dog',
  color3: 'Rabbit',
  yourTurn: '{who}’s turn',
  rolled: '{who} rolled {n}',
  rolling: 'Rolling…',
  roll: 'Roll',
  tapDie: 'Roll the die.',
  tapPawn: 'Tap a lit pawn.',
  cpuThinking: 'The computer is thinking…',
  notSix: 'Rolled {n}, not a 6 (try {attempt} of {max}).',
  noMove: 'No legal move. Next player.',
  sixUnused: 'That 6 cannot be played, so there is no extra roll. Next player.',
  extraRoll: '{who} played a 6 and rolls again.',
  won: '{who} filled the goal!',
  winDetail: 'All four pawns are home. Everyone else is still out on the cross.',
  playAgain: 'Play again',
  homeCount: 'Home {n}',
  trackCount: 'Track {n}',
  yardCount: 'Waiting {n}',
  logTitle: 'What just happened',
  logEmpty: 'Rolls and captures will show up here.',
  turnMark: 'Playing',
  playersTitle: 'Seats',
  attemptLabel: 'Try {attempt} of {max}',
  logMove: '{who} moved {n}.',
  logEnter: '{who} brought a pawn out on {n}.',
  logCapture: '{who} rolled {n} and sent {other} back to the corner.',
  logGoal: '{who} moved into the goal on {n}.',
  dieLabel: 'Die',
  rulesIntro: 'German Ludo uses a cross-shaped board: one die, four colors, four pawns each.',
  r1: 'Be the first to bring all four of your pawns from the corner waiting circles, once around the track, and into your four goal circles.',
  r2: 'The track is 40 spaces, including the four colored start gates. Travel around the cross in play order. Each color has a private lane of four goal spaces toward the center. You may not enter anyone else’s goal.',
  r3: 'On your turn, roll one die and move one pawn that many circles. You cannot split the number. If any move is legal, you must take one.',
  r4: 'A pawn leaves its corner only on a 6, and only onto your own start circle. It stops there. When a 6 can bring a pawn out, you must use it for that. An opponent on that circle is sent back. If your own pawn is standing there, the 6 moves that pawn off first.',
  r5: 'After you successfully use a 6, you roll again. Further 6s keep the turn going. There is no “three sixes” penalty. If the 6 cannot be played, the extra roll is lost and the turn passes.',
  r6: 'When none of your pawns is on the track, and none of your goal pawns can still move, you may roll up to three times looking for a 6. Three misses and the turn passes. If a goal pawn could still advance, you get only one roll.',
  r7: 'On the track you may pass other pawns; those circles still count. You may not land on your own pawn. One pawn per circle: no stacking and no blockades.',
  r8: 'Landing exactly on an opponent sends that pawn back to its corner, and you must take a capture when one is legal. No circle is safe, including your start circle. There is no 20-space bonus for a capture.',
  r9: 'After a full lap, just before you would reach your start circle again, the pawn turns into its goal lane. Count each goal circle. The roll must be exact, and you may not pass a pawn already in the goal. Reaching a goal circle does not award a 10-space bonus.',
  r10: 'The first player to occupy all four of their goal circles wins.',
  rulesHouse: 'Three rules are always on. While pawns are waiting, a pawn on your own start circle must move off as soon as it can. After that, a capture must be taken when one is possible. A 6 must then be used to bring a pawn out whenever the start circle can take one.',
  tutSkip: 'Skip',
  tutBack: 'Back',
  tutNext: 'Next',
  tutPlay: 'Set up a game',
  tutStep: 'Step {n} of {max}',
  tutPromptRoll: 'Tap the die.',
  tutPromptMove: 'Tap a lit pawn.',
  tut1Title: 'The goal',
  tut1Body: 'Bring all four pawns from the corner, once around the cross, and into the four colored spaces near the center. First to fill those four spaces wins. This board is a four-color cross, played with one die.',
  tut2Title: 'The board',
  tut2Body: 'Pale square tiles are the shared track. Each color has a larger diamond start gate, and play continues around the cross. Four recessed cups in the corner plaque are the waiting nest. The goal is the colored lane of diamonds pointing inward, and only you may use yours.',
  tut3Title: 'Roll one die',
  tut3Body: 'On your turn, tap the die. You cannot split the pips between two pawns. If a move is legal, you have to take one.',
  tut4Title: 'A 6 brings a pawn out',
  tut4Body: 'A 6 must bring a waiting pawn onto your start circle when that circle can take it. The pawn stops there. Several can go, so tap a lit pawn.',
  tut5Title: 'A 6 is another roll',
  tut5Body: 'Once that 6 has been played, the same player rolls again. More 6s keep the turn going. There is no limit and no penalty. Roll again.',
  tut6Title: 'Walk the track',
  tut6Body: 'The pawn moves that many circles forward on its own. On the track it may pass other pawns, and the circles it passes still count.',
  tut7Title: 'Sending a pawn home',
  tut7Body: 'Landing on an opponent sends them back to their corner, and the game must capture when it can. There is no extra 20-space move. Watch the bear get knocked home.',
  tut8Title: 'You can’t land on yourself',
  tut8Body: 'One pawn per circle. You may not stop on your own pawn, and two pawns cannot stack into a blockade. Passing on the track is allowed. The crossed circle is illegal, so the pawn that can move goes by itself.',
  tut9Title: 'Exact count to finish',
  tut9Body: 'After one full lap, the pawn turns off the track just before its own start circle. Count the goal circles one by one: 1 enters the first, 2 the second. You cannot overshoot. There is no 10-space bonus. Watch it go in.',
  tut10Title: 'No jumping in the goal',
  tut10Body: 'A pawn already in the goal blocks the way. You may not leap over it. The pawn in front moves up on its own; the one outside cannot come in yet.',
  tut11Title: 'Three tries when the track is empty',
  tut11Body: 'If you have no pawn on the track, and nothing in the goal can still advance, you may roll up to three times for a 6. Tap the die and watch the three tries.',
  tut12Title: 'Not the two-dice rules',
  tut12Body: 'If you know the two-dice American race: here you enter on a 6, not a 5. There are no safe spaces and no blockades — you may pass pawns, but you may not land on your own or stack two on a circle. A capture only sends that pawn to its corner; there is no 20-space bonus. Reaching a goal circle gives no 10-space bonus. One die means a 6 is another roll: there are no doubles and no three-doubles penalty. You still need an exact roll to move into the goal.',
  tut13Title: 'You can play now',
  tut13Body: 'Choose 2 to 4 players. Each seat can be a person or the computer, so one person can play alone. A 6 must bring a pawn out when it can, your start circle must be cleared while pawns are waiting, and a capture is mandatory. The language button remembers your choice.',
}

const zh = {
  title: '德式飛行棋',
  subtitle: '四色十字競速',
  meta: '在瀏覽器裡玩德式飛行棋：同機對戰，或和電腦下。',
  language: '語言',
  howToPlay: '怎麼玩',
  rules: '規則',
  newGame: '新局',
  backToGame: '回到這局',
  close: '關閉',
  setupTitle: '新局設定',
  nameLabel: '名字',
  abandonAsk: '確定要放棄目前這局嗎？',
  abandonYes: '放棄',
  abandonNo: '繼續這局',
  soundOn: '音效',
  soundMuted: '靜音',
  keyHint: '按空白鍵或 Enter 擲骰。Esc 關閉對話框。',
  yourTurnLabel: '輪到你',
  openSeat: '空位',
  dieShowing: '擲骰，目前是 {n}',
  playerCount: '玩家人數',
  humansHint: '一個人也能玩。其他座位交給電腦就好。',
  twoHint: '兩人時坐在對面：貓與狗。',
  human: '真人',
  computer: '電腦',
  namePh: '可不填',
  startGame: '開始',
  color0: '貓',
  color1: '熊',
  color2: '狗',
  color3: '兔',
  yourTurn: '{who}的回合',
  rolled: '{who}擲出 {n}',
  rolling: '擲骰中…',
  roll: '擲骰',
  tapDie: '請擲骰。',
  tapPawn: '點亮起的棋子。',
  cpuThinking: '電腦思考中…',
  notSix: '擲出 {n}，不是 6（第 {attempt}／{max} 次）。',
  noMove: '沒有可走的步，換下一位。',
  sixUnused: '這顆 6 無路可走，不能再擲，換下一位。',
  extraRoll: '{who}用掉了 6，可以再擲一次。',
  won: '{who}把終點放滿了！',
  winDetail: '四顆棋子都進了自己的終點。其他顏色還在十字跑道上。',
  playAgain: '再來一局',
  homeCount: '終點 {n}',
  trackCount: '跑道 {n}',
  yardCount: '等候 {n}',
  logTitle: '剛剛發生的事',
  logEmpty: '擲骰和吃子會記在這裡。',
  turnMark: '進行中',
  playersTitle: '座位',
  attemptLabel: '第 {attempt}／{max} 次',
  logMove: '{who}走了 {n} 步。',
  logEnter: '{who}用 {n} 把棋子放到出發圈。',
  logCapture: '{who}擲出 {n}，把{other}送回角落。',
  logGoal: '{who}用 {n} 走進終點。',
  dieLabel: '骰子',
  rulesIntro: '德式飛行棋用的是十字棋盤：一顆骰子、四種顏色、每色四顆棋子。',
  r1: '最先把四顆棋子從角落的等候巢，沿著跑道走完一圈，再全部放進自己四格終點的人獲勝。',
  r2: '跑道一共 40 格，包含四個彩色大出發門。沿著十字依序前進。每種顏色在靠近中心的地方有四格終點，只有自己能走進去。',
  r3: '輪到你時擲一顆骰子，用一顆已經在路上的棋子走那麼多格。點數不能拆開。只要有合法的走法，就一定要走。',
  r4: '棋子離開角落必須擲到 6，而且只能放到自己的出發圈，放到就停。只要出得了子，這顆 6 就一定要用來出子。出發圈上若是別人的棋子，就把對方送回。若是自己的棋子擋在上面，這顆 6 要先把那顆棋子走開。',
  r5: '成功用掉一顆 6 之後，同一位再擲一次。連續擲出 6 就繼續。沒有「三次 6 要罰」的規則。如果這顆 6 根本無路可走，就不能再擲，直接換人。',
  r6: '當你的棋子都不在跑道上，而且終點裡的棋子也不能再前進時，最多可以擲三次找 6。三次都不是 6 就換人。只要終點裡還有棋子走得動，就只能擲一次。',
  r7: '跑道上可以越過別人的棋子，被越過的格子也要算進點數。不能停在自己的棋子上。每一格同時只能有一顆棋子，不能疊子，也不能用兩顆棋子封路。',
  r8: '若剛好停在對手的棋子上，就把對方送回它的角落；只要吃得到，就一定要吃。本棋盤沒有安全格，連自己的出發圈也一樣會被吃。吃子沒有再走 20 步的獎勵。',
  r9: '棋子繞場一圈後，在回到自己出發圈之前轉進終點列。終點四格要逐格計算，點數必須剛好，不能走出終點外，也不能跳過已經在終點裡的棋子。走進終點沒有再走 10 步的獎勵。',
  r10: '最先把自己的四格終點都放上棋子的人獲勝。',
  rulesHouse: '這三條一直有效。等候區還有棋子時，站在自己出發圈上的棋子一有機會就要先走開。接下來，只要吃得到就一定要吃。然後，只要出發圈進得去，擲出的 6 就一定要用來出子。',
  tutSkip: '跳過',
  tutBack: '上一步',
  tutNext: '下一步',
  tutPlay: '去開局',
  tutStep: '第 {n}／{max} 步',
  tutPromptRoll: '請按骰子。',
  tutPromptMove: '請點亮起的棋子。',
  tut1Title: '這局在比什麼',
  tut1Body: '把四顆棋子從角落出發，沿著十字走完一圈，再走進靠近中心的四個彩色格。最先放滿自己這四格的人獲勝。這副棋盤是四色十字跑道，只用一顆骰子。',
  tut2Title: '棋盤怎麼看',
  tut2Body: '淺色方磚是大家共用的跑道。每色有一扇較大的菱形出發門，前進方向是沿著十字繞行。角落牌匾裡四個凹槽是等候巢。終點是通往中心的彩色菱形列，只有自己的棋子能進去。',
  tut3Title: '擲一顆骰子',
  tut3Body: '輪到你時按這顆骰子。點數不能拆給兩顆棋子。只要有合法的走法，就一定要走。',
  tut4Title: '擲出 6 才能出子',
  tut4Body: '只要出得了子，擲出的 6 就一定要把等候中的棋子放到出發圈。放到就停，不會再往前走。有好幾顆能走時，請點一顆亮起的棋子。',
  tut5Title: '6 可以再擲一次',
  tut5Body: '這顆 6 成功走完之後，同一位再擲一次。接著又是 6 就繼續擲。沒有次數上限，也不受罰。請再擲一次。',
  tut6Title: '沿著跑道走',
  tut6Body: '點數是幾，棋子就自己往前走幾格。跑道上可以越過別人的棋子，那些格子也要算進去。',
  tut7Title: '吃子',
  tut7Body: '如果剛好停在對手的棋子上，就把對方送回它的角落。吃得到就一定要吃。沒有再走 20 步這回事。看熊棋被打回角落。',
  tut8Title: '不能停在自己的棋子上',
  tut8Body: '每一格只能有一顆棋子。不能停在自己的棋子上，也不能兩顆疊在一起當成封鎖。跑道上可以越過去。打叉的那一格不能落，走得了的那顆會自己走。',
  tut9Title: '進終點要點數剛好',
  tut9Body: '繞完一圈後，在回到自己出發圈之前轉進終點。四格要一格一格算：走 1 進第一格，走 2 進第二格。不能走出終點外面。走進終點沒有再走 10 步的獎勵。看它自己走進去。',
  tut10Title: '終點裡不能跳過',
  tut10Body: '終點已經有棋子時，後面的不能從它頭上跳過去。前面那顆會自己往裡走，外面這顆現在還進不來。',
  tut11Title: '跑道空著可以擲三次',
  tut11Body: '如果你沒有棋子在跑道上，而且終點裡的棋子也不能再前進，最多可以擲三次找 6。請按骰子，看這三次。',
  tut12Title: '和美式雙骰規則不一樣',
  tut12Body: '如果你玩過美式的雙骰十字棋：這裡出子看的是 6，不是 5。沒有安全格，也沒有封鎖——棋子可以越過別人，但不能停在自己的棋子上，也不能兩顆疊在同一格。吃子只會把對方送回角落，沒有再走 20 步的獎勵；走進終點也沒有 10 步獎勵。這裡只有一顆骰子，擲出 6 可以再擲一次，沒有「雙骰」，也沒有「連續三次雙骰受罰」。走進終點仍然要點數剛好。',
  tut13Title: '可以開打了',
  tut13Body: '可以選 2 到 4 人。每個座位可以是真人或電腦，所以一個人也能玩。擲出 6 能出子就一定要出，等候區還有棋子時出發圈一定要讓出來，而且吃得到就一定要吃。語言按鈕會記住你的選擇。',
} satisfies Record<keyof typeof en, string>

function assertSameKeys(a: Record<string, string>, b: Record<string, string>): void {
  void a
  void b
}
assertSameKeys(en, zh)
assertSameKeys(zh, en)

const DICT = { 'zh-TW': zh, en } as const
export type Key = keyof typeof en

function lookup(table: object, key: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(table, key)) return undefined
  const value = (table as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : undefined
}

export function t(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  const template = lookup(DICT[lang], key) ?? lookup(en, key) ?? ''
  if (!vars) return template
  return template.replace(/\{([A-Za-z0-9_]+)\}/g, (token, name: string) => {
    if (!Object.prototype.hasOwnProperty.call(vars, name)) return token
    const value = vars[name]
    if (typeof value !== 'string' && typeof value !== 'number') return token
    return String(value)
  })
}

export function nameOf(lang: Lang, seats: readonly Seat[], color: number): string {
  const seat = seats.find((s) => s.color === color)
  const custom = sanitizeName(seat?.name)
  if (custom) return custom
  if (color === 0 || color === 1 || color === 2 || color === 3) return t(lang, `color${color}`)
  return ''
}

export function formatNote(lang: Lang, note: Note, seats: readonly Seat[]): string {
  if (!lookup(en, note.k)) return ''
  return t(lang, note.k as Key, {
    who: note.who === undefined ? '' : nameOf(lang, seats, note.who),
    other: note.other === undefined ? '' : nameOf(lang, seats, note.other),
    n: note.n ?? '',
    attempt: note.attempt ?? '',
    max: note.max ?? '',
  })
}

const LANG_KEY = 'parcheesi.lang'
const TUTORIAL_KEY = 'parcheesi.tutorialSeen'

export function loadLang(): Lang {
  try {
    return localStorage.getItem(LANG_KEY) === 'zh-TW' ? 'zh-TW' : 'en'
  } catch {
    return 'en'
  }
}

export function saveLang(lang: Lang): void {
  try {
    localStorage.setItem(LANG_KEY, lang)
  } catch {
    /* private mode */
  }
}

export function tutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_KEY) === '1'
  } catch {
    return false
  }
}

export function markTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_KEY, '1')
  } catch {
    /* private mode */
  }
}
