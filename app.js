const ranks = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const suits = ["♠", "♥", "♦", "♣"];

const rankValue = {
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "T": 10,
  "J": 11,
  "Q": 12,
  "K": 13,
  "A": 14
};

let currentStage = "preflop";

function createDeck() {
  const deck = [];
  for (const rank of ranks) {
    for (const suit of suits) {
      deck.push(rank + suit);
    }
  }
  return deck;
}

function setupSelects() {
  const ids = ["hole1", "hole2", "board1", "board2", "board3", "board4", "board5"];
  const deck = createDeck();

  ids.forEach(id => {
    const select = document.getElementById(id);
    select.innerHTML = "";

    if (id.startsWith("board")) {
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "-";
      select.appendChild(empty);
    }

    deck.forEach(card => {
      const option = document.createElement("option");
      option.value = card;
      option.textContent = card;
      select.appendChild(option);
    });
  });

  document.getElementById("hole1").value = "Q♠";
  document.getElementById("hole2").value = "Q♥";
}

function setupStageButtons() {
  const buttons = document.querySelectorAll(".stage-btn");

  buttons.forEach(button => {
    button.addEventListener("click", () => {
      buttons.forEach(btn => btn.classList.remove("active"));
      button.classList.add("active");
      currentStage = button.dataset.stage;
      updateBoardAvailability();
    });
  });
}

function updateBoardAvailability() {
  const boardIds = ["board1", "board2", "board3", "board4", "board5"];

  let required = 0;
  if (currentStage === "flop") required = 3;
  if (currentStage === "turn") required = 4;
  if (currentStage === "river") required = 5;

  boardIds.forEach((id, index) => {
    const select = document.getElementById(id);

    if (index < required) {
      select.disabled = false;
      select.style.opacity = "1";
    } else {
      if (currentStage === "preflop") {
        select.value = "";
      }
      select.disabled = currentStage === "preflop";
      select.style.opacity = currentStage === "preflop" ? "0.45" : "1";
    }
  });
}

function getSelectedCards() {
  const hole = [
    document.getElementById("hole1").value,
    document.getElementById("hole2").value
  ];

  const board = [
    document.getElementById("board1").value,
    document.getElementById("board2").value,
    document.getElementById("board3").value,
    document.getElementById("board4").value,
    document.getElementById("board5").value
  ].filter(card => card !== "");

  return { hole, board };
}

function hasDuplicateCards(cards) {
  return new Set(cards).size !== cards.length;
}

function removeKnownCards(deck, knownCards) {
  return deck.filter(card => !knownCards.includes(card));
}

function shuffle(array) {
  const copy = [...array];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
}

function cardRank(card) {
  return card[0];
}

function cardSuit(card) {
  return card[1];
}

function evaluateFive(cards) {
  const values = cards.map(card => rankValue[cardRank(card)]).sort((a, b) => b - a);
  const suitsOnly = cards.map(card => cardSuit(card));

  const counts = {};
  values.forEach(v => {
    counts[v] = (counts[v] || 0) + 1;
  });

  const groups = Object.keys(counts)
    .map(v => ({
      value: Number(v),
      count: counts[v]
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.value - a.value;
    });

  const isFlush = suitsOnly.every(s => s === suitsOnly[0]);

  const uniqueValues = [...new Set(values)].sort((a, b) => b - a);
  let straightHigh = null;

  for (let i = 0; i <= uniqueValues.length - 5; i++) {
    const slice = uniqueValues.slice(i, i + 5);
    if (slice[0] - slice[4] === 4) {
      straightHigh = slice[0];
      break;
    }
  }

  if (
    uniqueValues.includes(14) &&
    uniqueValues.includes(5) &&
    uniqueValues.includes(4) &&
    uniqueValues.includes(3) &&
    uniqueValues.includes(2)
  ) {
    straightHigh = 5;
  }

  const isStraight = straightHigh !== null;

  if (isStraight && isFlush) return [8, straightHigh];

  if (groups[0].count === 4) {
    const kicker = groups.find(g => g.count === 1).value;
    return [7, groups[0].value, kicker];
  }

  if (groups[0].count === 3 && groups[1] && groups[1].count === 2) {
    return [6, groups[0].value, groups[1].value];
  }

  if (isFlush) return [5, ...values];

  if (isStraight) return [4, straightHigh];

  if (groups[0].count === 3) {
    const kickers = groups.filter(g => g.count === 1).map(g => g.value).sort((a, b) => b - a);
    return [3, groups[0].value, ...kickers];
  }

  if (groups[0].count === 2 && groups[1] && groups[1].count === 2) {
    const pairValues = groups.filter(g => g.count === 2).map(g => g.value).sort((a, b) => b - a);
    const kicker = groups.find(g => g.count === 1).value;
    return [2, ...pairValues, kicker];
  }

  if (groups[0].count === 2) {
    const kickers = groups.filter(g => g.count === 1).map(g => g.value).sort((a, b) => b - a);
    return [1, groups[0].value, ...kickers];
  }

  return [0, ...values];
}

function combinations(array, size) {
  const result = [];

  function backtrack(start, combo) {
    if (combo.length === size) {
      result.push(combo);
      return;
    }

    for (let i = start; i < array.length; i++) {
      backtrack(i + 1, [...combo, array[i]]);
    }
  }

  backtrack(0, []);
  return result;
}

function evaluateBest(cards) {
  const fiveCardCombos = combinations(cards, 5);
  let best = null;

  for (const combo of fiveCardCombos) {
    const score = evaluateFive(combo);
    if (!best || compareScores(score, best) > 0) {
      best = score;
    }
  }

  return best;
}

function compareScores(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const av = a[i] || 0;
    const bv = b[i] || 0;

    if (av > bv) return 1;
    if (av < bv) return -1;
  }

  return 0;
}

function simulateWinrate(players, heroHand, boardCards) {
  const simulations = 7000;
  let wins = 0;
  let ties = 0;

  const knownCards = [...heroHand, ...boardCards];
  const deck = removeKnownCards(createDeck(), knownCards);

  for (let i = 0; i < simulations; i++) {
    const shuffled = shuffle(deck);
    let index = 0;

    const opponents = [];

    for (let p = 0; p < players - 1; p++) {
      opponents.push([shuffled[index], shuffled[index + 1]]);
      index += 2;
    }

    const fullBoard = [...boardCards];

    while (fullBoard.length < 5) {
      fullBoard.push(shuffled[index]);
      index++;
    }

    const heroScore = evaluateBest([...heroHand, ...fullBoard]);

    let bestOpponentScore = null;

    for (const opponentHand of opponents) {
      const opponentScore = evaluateBest([...opponentHand, ...fullBoard]);

      if (!bestOpponentScore || compareScores(opponentScore, bestOpponentScore) > 0) {
        bestOpponentScore = opponentScore;
      }
    }

    const result = compareScores(heroScore, bestOpponentScore);

    if (result > 0) wins++;
    if (result === 0) ties++;
  }

  return ((wins + ties * 0.5) / simulations) * 100;
}

function getRequiredWinrate(pot, callAmount) {
  if (callAmount <= 0) return 0;
  return (callAmount / (pot + callAmount)) * 100;
}

function getBetAmounts(winrate, pot, bb, stage) {
  if (stage === "preflop") {
    return {
      bet: Math.round(bb * 2.5),
      raiseLow: Math.round(bb * 2.5),
      raiseHigh: Math.round(bb * 3)
    };
  }

  if (winrate >= 75) {
    return {
      bet: Math.round(pot * 0.67),
      raiseLow: Math.round(pot * 0.75),
      raiseHigh: Math.round(pot)
    };
  }

  if (winrate >= 55) {
    return {
      bet: Math.round(pot * 0.5),
      raiseLow: Math.round(pot * 0.67),
      raiseHigh: Math.round(pot * 0.8)
    };
  }

  if (winrate >= 35) {
    return {
      bet: Math.round(pot * 0.33),
      raiseLow: Math.round(pot * 0.5),
      raiseHigh: Math.round(pot * 0.67)
    };
  }

  return {
    bet: 0,
    raiseLow: 0,
    raiseHigh: 0
  };
}

function resetActionCards() {
  const ids = ["betBtn", "callBtn", "raiseBtn", "checkBtn", "foldBtn"];
  ids.forEach(id => {
    document.getElementById(id).className = "action-card";
  });
}

function applyActionClass(id, className) {
  document.getElementById(id).classList.add(className);
}

function getActionAdvice(winrate, requiredWinrate, pot, callAmount, bb, stage) {
  const amounts = getBetAmounts(winrate, pot, bb, stage);

  const advice = {
    best: "",
    good: [],
    caution: [],
    bad: [],
    reason: "",
    betText: amounts.bet > 0 ? `${amounts.bet}円前後` : "-",
    callText: callAmount > 0 ? `${callAmount}円` : "-",
    raiseText: amounts.raiseLow > 0 ? `${amounts.raiseLow}〜${amounts.raiseHigh}円` : "-",
    checkText: "様子見",
    foldText: "降りる"
  };

  if (stage === "preflop") {
    if (winrate >= 60) {
      advice.best = "raiseBtn";
      advice.good = ["betBtn"];
      advice.caution = ["callBtn"];
      advice.bad = ["foldBtn"];
      advice.reason = "プリフロップでかなり強いハンドです。BBの2.5〜3倍を目安にレイズ候補です。";
    } else if (winrate >= 45) {
      advice.best = "callBtn";
      advice.good = ["raiseBtn"];
      advice.caution = ["betBtn"];
      advice.bad = ["foldBtn"];
      advice.reason = "そこそこ戦えるハンドです。無理に大きく打たず、コールか小さめレイズ候補です。";
    } else if (winrate >= 30) {
      advice.best = "checkBtn";
      advice.caution = ["callBtn"];
      advice.bad = ["betBtn", "raiseBtn"];
      advice.reason = "強くはないため、様子見が安全です。強いレイズには注意してください。";
    } else {
      advice.best = "foldBtn";
      advice.caution = ["checkBtn"];
      advice.bad = ["betBtn", "raiseBtn", "callBtn"];
      advice.reason = "勝率が低いため、基本はフォールド寄りです。";
    }

    return advice;
  }

  if (callAmount <= 0) {
    if (winrate >= 70) {
      advice.best = "betBtn";
      advice.good = ["raiseBtn"];
      advice.caution = ["checkBtn"];
      advice.bad = ["foldBtn"];

      advice.reason = `勝率が高いです。ポット${pot}円に対して、${amounts.bet}円前後のベットでバリューを取りに行く候補です。`;

    } else if (winrate >= 45) {

      advice.best = "checkBtn";

      advice.good = ["betBtn"];

      advice.caution = ["raiseBtn"];

      advice.bad = ["foldBtn"];

      advice.reason = "中くらいの勝率です。チェックで様子見、打つなら小さめベットが安全です。";

    } else {

      advice.best = "checkBtn";

      advice.caution = ["foldBtn"];

      advice.bad = ["betBtn", "raiseBtn"];

      advice.reason = "勝率が低めです。無理に打たず、チェックで様子見が安全です。";

    }

    return advice;

  }

  if (winrate >= requiredWinrate + 25) {

    advice.best = "raiseBtn";

    advice.good = ["callBtn", "betBtn"];

    advice.caution = ["checkBtn"];

    advice.bad = ["foldBtn"];

    advice.reason = "勝率が必要勝率を大きく上回っています。コールだけでなく、レイズも候補です。";

  } else if (winrate >= requiredWinrate + 10) {

    advice.best = "callBtn";

    advice.good = ["betBtn"];

    advice.caution = ["raiseBtn"];

    advice.bad = ["foldBtn"];

    advice.reason = "勝率が必要勝率を上回っています。まずはコールOK寄りです。";

  } else if (winrate >= requiredWinrate) {

    advice.best = "callBtn";

    advice.caution = ["checkBtn"];

    advice.bad = ["raiseBtn", "betBtn", "foldBtn"];

    advice.reason = "必要勝率はギリギリ超えています。大きなレイズは避けて、コール寄りです。";

  } else {

    advice.best = "foldBtn";

    advice.caution = ["callBtn"];

    advice.bad = ["raiseBtn", "betBtn"];

    advice.reason = "勝率が必要勝率を下回っています。コールすると損しやすいので、フォールド寄りです。";

  }

  return advice;

}

function showActionAdvice(winrate, requiredWinrate, pot, callAmount, bb, stage) {

  resetActionCards();

  const advice = getActionAdvice(winrate, requiredWinrate, pot, callAmount, bb, stage);

  if (advice.best) applyActionClass(advice.best, "best");

  advice.good.forEach(id => applyActionClass(id, "good"));

  advice.caution.forEach(id => applyActionClass(id, "caution"));

  advice.bad.forEach(id => applyActionClass(id, "bad"));

  document.getElementById("betText").textContent = advice.betText;

  document.getElementById("callText").textContent = advice.callText;

  document.getElementById("raiseText").textContent = advice.raiseText;

  document.getElementById("checkText").textContent = advice.checkText;

  document.getElementById("foldText").textContent = advice.foldText;

  document.getElementById("betAmount").textContent = advice.betText.replace("円前後", "");

  document.getElementById("raiseAmount").textContent = advice.raiseText.replace("円", "");

  document.getElementById("actionReason").textContent = advice.reason;

}

function normalizeHandName(hand) {

  const r1 = cardRank(hand[0]);

  const r2 = cardRank(hand[1]);

  const v1 = rankValue[r1];

  const v2 = rankValue[r2];

  const high = v1 >= v2 ? r1 : r2;

  const low = v1 >= v2 ? r2 : r1;

  const suited = cardSuit(hand[0]) === cardSuit(hand[1]);

  if (high === low) return `${high}${low}`;

  return `${high}${low}${suited ? "s" : "o"}`;

}

function getDangerOpponentHands(heroHand, boardCards) {

  if (boardCards.length < 3) {

    return [];

  }

  const knownCards = [...heroHand, ...boardCards];

  const deck = removeKnownCards(createDeck(), knownCards);

  const heroScore = evaluateBest([...heroHand, ...boardCards]);

  const dangerMap = {};

  for (let i = 0; i < deck.length; i++) {

    for (let j = i + 1; j < deck.length; j++) {

      const opponentHand = [deck[i], deck[j]];

      const opponentScore = evaluateBest([...opponentHand, ...boardCards]);

      if (compareScores(opponentScore, heroScore) > 0) {

        const name = normalizeHandName(opponentHand);

        dangerMap[name] = (dangerMap[name] || 0) + 1;

      }

    }

  }

  return Object.entries(dangerMap)

    .map(([hand, count]) => ({ hand, count }))

    .sort((a, b) => b.count - a.count)

    .slice(0, 10);

}

function showDangerHands(heroHand, boardCards, players) {

  const area = document.getElementById("dangerHands");

  if (boardCards.length < 3) {

    area.innerHTML = "フロップ以降で表示されます。";

    return;

  }

  const dangerHands = getDangerOpponentHands(heroHand, boardCards);

  if (dangerHands.length === 0) {

    area.innerHTML = "現時点であなたより強いハンド候補は少ないです。";

    return;

  }

  area.innerHTML = dangerHands.map(item => {

    const estimatedPeople = Math.min(players - 1, Math.max(1, Math.round(item.count / 4)));

    return `

      <div class="danger-hand">

        <span class="hand">${item.hand}</span>

        <span class="count">${estimatedPeople}人</span>

      </div>

    `;

  }).join("");

}

function showMemo(winrate, requiredWinrate, boardCards) {

  const memoList = document.getElementById("memoList");

  const memos = [];

  if (winrate >= requiredWinrate) {

    memos.push("勝率が必要勝率を上回っています。続行しやすい状況です。");

  } else {

    memos.push("勝率が必要勝率を下回っています。無理なコールは損しやすいです。");

  }

  if (boardCards.length >= 3) {

    memos.push("相手が強いAやKを持っている可能性、セット、ツーペアに注意してください。");

    memos.push("ターン以降はストレート・フラッシュのドローにも注意してください。");

  } else {

    memos.push("プリフロップはポジションと参加人数によって強さが変わります。");

  }

  memoList.innerHTML = memos.map(memo => `<li>${memo}</li>`).join("");

}

function validate(stage, players, hole, board) {

  const allCards = [...hole, ...board];

  if (hasDuplicateCards(allCards)) {

    alert("同じカードが選ばれています。別のカードを選んでください。");

    return false;

  }

  if (players < 2 || players > 9) {

    alert("参加人数は2〜9人で入力してください。");

    return false;

  }

  if (stage === "flop" && board.length < 3) {

    alert("フロップではボードカードを3枚選んでください。");

    return false;

  }

  if (stage === "turn" && board.length < 4) {

    alert("ターンではボードカードを4枚選んでください。");

    return false;

  }

  if (stage === "river" && board.length < 5) {

    alert("リバーではボードカードを5枚選んでください。");

    return false;

  }

  return true;

}

function calculate() {

  const players = Number(document.getElementById("players").value);

  const pot = Number(document.getElementById("pot").value);

  const callAmount = Number(document.getElementById("callAmount").value);

  const bb = Number(document.getElementById("bb").value);

  const { hole, board } = getSelectedCards();

  if (!validate(currentStage, players, hole, board)) return;

  document.getElementById("winrateText").textContent = "計算中...";

  setTimeout(() => {

    const winrate = simulateWinrate(players, hole, board);

    const requiredWinrate = getRequiredWinrate(pot, callAmount);

    document.getElementById("winrateText").textContent = `${winrate.toFixed(1)}%`;

    document.getElementById("winrateFill").style.width = `${winrate}%`;

    document.getElementById("requiredWinrate").textContent = `${requiredWinrate.toFixed(1)}%`;

    showActionAdvice(winrate, requiredWinrate, pot, callAmount, bb, currentStage);

    showDangerHands(hole, board, players);

    showMemo(winrate, requiredWinrate, board);

  }, 50);

}

function resetApp() {

  setupSelects();

  ["board1", "board2", "board3", "board4", "board5"].forEach(id => {

    document.getElementById(id).value = "";

  });

  document.getElementById("winrateText").textContent = "--%";

  document.getElementById("winrateFill").style.width = "0%";

  document.getElementById("requiredWinrate").textContent = "--%";

  document.getElementById("dangerHands").textContent = "--";

  document.getElementById("actionReason").textContent = "カードを選んで計算してください。";

}

setupSelects();

setupStageButtons();

updateBoardAvailability();

document.getElementById("calculateBtn").addEventListener("click", calculate);

document.getElementById("resetBtn").addEventListener("click", resetApp);