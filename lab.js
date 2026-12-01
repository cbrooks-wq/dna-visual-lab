"use strict";

const get = (id) => document.getElementById(id);
const projector = get("projector");
const links = document.querySelectorAll('a[href$=".html"]');
let large = new URLSearchParams(location.search).get("projector") === "1";

function showProjectorMode() {
  document.body.classList.toggle("projector", large);
  projector.setAttribute("aria-pressed", String(large));
  projector.textContent = large ? "Exit projector mode" : "Projector mode";
  for (const link of links) {
    const file = link.getAttribute("href").split("?")[0];
    link.setAttribute("href", large ? file + "?projector=1" : file);
  }
}
projector.addEventListener("click", () => {
  large = !large;
  showProjectorMode();
  try {
    const url = new URL(location.href);
    if (large) url.searchParams.set("projector", "1");
    else url.searchParams.delete("projector");
    history.replaceState(null, "", url);
  } catch {
    // Navigation links still carry the projector setting when opened from disk.
  }
});
showProjectorMode();

// Shuffle a copy so answers keep their original scoring values.
function shuffled(items) {
  const order = Array.from(items);
  for (let index = order.length - 1; index > 0; index--) {
    const next = Math.floor(Math.random() * (index + 1));
    [order[index], order[next]] = [order[next], order[index]];
  }
  return order;
}

function setupBuilder() {
  const molecule = get("molecule");
  const template = "TACGGT";
  const complement = "ATGCCA";
  const rnaTarget = "AUGCCA";
  const choices = get("bases");
  const feedback = get("model-feedback");
  let built = [];

  function row(label, sequence, start, end, editable = false) {
    const cells = Array.from({ length: 6 }, (_, index) =>
      '<span class="base">' + (sequence[index] || "·") + "</span>").join("");
    return '<p>' + label + '</p><div class="base-row' + (editable ? " new" : "") +
      '"><span>' + start + "</span>" + cells + "<span>" + end + "</span></div>";
  }

  function render() {
    const dna = molecule.value === "dna";
    get("model-instructions").textContent = dna
      ? "Build the complementary strand from left to right. Put one base opposite each template base."
      : "Build a single RNA strand complementary to the DNA template shown. Choose the base that pairs with A in RNA.";
    get("strand").innerHTML = row("Original DNA Template", template, "3′", "5′") +
      row(dna ? "Your New DNA Strand" : "Your RNA Strand", built, "5′", "3′", true);
    get("undo").disabled = built.length === 0;
    get("clear-model").disabled = built.length === 0;
    for (const button of choices.children) {
      button.setAttribute("aria-disabled", String(built.length === 6));
    }
  }

  function reset() {
    built = [];
    feedback.textContent = "";
    choices.replaceChildren();
    for (const base of shuffled("ATUCG")) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = base;
      button.setAttribute("aria-label", "Add " + base);
      button.addEventListener("click", () => {
        if (built.length === 6) {
          feedback.textContent = "The model is full. Check it or undo a base.";
          return;
        }
        built.push(base);
        render();
        feedback.textContent = "Added " + base + " at position " + built.length + " of 6.";
      });
      choices.append(button);
    }
    render();
  }

  molecule.addEventListener("change", reset);
  get("undo").addEventListener("click", () => {
    built.pop();
    render();
    if (!built.length) choices.firstElementChild.focus();
    feedback.textContent = "Last base removed.";
  });
  get("clear-model").addEventListener("click", () => {
    built = [];
    render();
    choices.firstElementChild.focus();
    feedback.textContent = "Model cleared.";
  });
  get("check-model").addEventListener("click", () => {
    const dna = molecule.value === "dna";
    const target = dna ? complement : rnaTarget;
    const mismatch = built.findIndex((base, index) => base !== target[index]);
    if (built.length < 6) {
      feedback.textContent = "Fill all six positions first.";
    } else if (built.includes(dna ? "U" : "T")) {
      feedback.textContent = dna
        ? "Check the U in your model. DNA uses thymine (T) where RNA uses uracil (U)."
        : "Check the T in your model. RNA uses uracil (U) in place of thymine (T).";
    } else if (mismatch >= 0) {
      feedback.textContent = dna
        ? "Check position " + (mismatch + 1) + ". In DNA, A pairs with T and C pairs with G."
        : "Check position " + (mismatch + 1) + " against the DNA template. A on the DNA template pairs with U in RNA. T on the template pairs with A in RNA.";
    } else {
      feedback.textContent = dna
        ? "Model correct. Complementary bases pair across the strands, and the labeled ends run in opposite directions."
        : "Model correct. This RNA strand has ribose in its backbone and uses U in place of T.";
    }
  });
  reset();
}

const original = "#243d56";
const copied = "#00766b";
const primer = "#af4c00";
const origin = "#6b3589";
function svg(width, height, description, drawing) {
  return '<svg viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="' +
    description + '">' + drawing + "</svg>";
}
function path(points, color, width = 4, extra = "") {
  return '<path d="' + points + '" fill="none" stroke="' + color +
    '" stroke-width="' + width + '" ' + extra + '/>';
}
function label(x, y, words, size = 18) {
  return '<text x="' + x + '" y="' + y + '" font-size="' + size + '">' + words + "</text>";
}
function dot(x, y) {
  return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + copied + '" stroke="white"/>';
}

function wireSteps(previous, next, reset, count, render) {
  let step = 0;
  function show() {
    render(step);
    get(previous).disabled = step === 0;
    get(next).disabled = step === count - 1;
  }
  get(previous).addEventListener("click", () => {
    step--;
    show();
    if (!step) get(next).focus();
  });
  get(next).addEventListener("click", () => {
    step++;
    show();
    if (step === count - 1) get(previous).focus();
  });
  get(reset).addEventListener("click", () => {
    step = 0;
    show();
  });
  show();
}

function setupReplication() {
  const steps = [
    ["Start With Two Original Strands", "DNA strands run in opposite directions. Each can serve as a template."],
    ["Open and Stabilize the Fork", "Helicase separates the strands. Topoisomerase relieves twisting ahead of the fork. Single-strand binding proteins hold the separated strands open."],
    ["Place RNA Primers", "Primase makes short RNA primers. The leading strand starts with one primer. The lagging strand needs a new primer for each fragment as the fork opens."],
    ["Extend Both New Strands", "DNA polymerase adds complementary DNA to the 3′ end, so each new strand grows 5′ to 3′. The leading strand grows toward the fork. Lagging fragments grow away from it. Many DNA polymerases proofread as they go."],
    ["Replace Primers With DNA", "Enzymes remove RNA primers, and DNA polymerase fills the gaps with DNA. Small breaks in the backbone remain between adjacent DNA stretches."],
    ["Seal the Breaks", "DNA ligase seals breaks in the sugar-phosphate backbone. When copying is complete, each double helix has one original strand and one new strand. This is called semiconservative replication."]
  ];

  // The paired region is drawn as a helix. Open strands keep visible nucleotide rungs.
  function forkDiagram(step, missing = "") {
    let drawing = '<defs><radialGradient id="protein-shading-' + missing + '">' +
      '<stop stop-color="#fff"/><stop offset="1" stop-color="#64778e"/></radialGradient></defs>';
    const bases = ["#f0aa63", "#caa0eb", "#9bbfec", "#e0cc72"];
    const forkX = step ? 418 : 40;
    function strand(points, color) {
      return path(points, "#16374e", 10, 'stroke-linecap="round"') +
        path(points, color, 6, 'stroke-linecap="round"');
    }
    function protein(x, y, name, color) {
      const width = name.length * 7.5 + 19;
      return '<rect x="' + (x - width / 2) + '" y="' + (y - 10) + '" width="' +
        width + '" height="20" rx="9" fill="' + color + '" stroke="#526777"/>' +
        '<ellipse cx="' + (x - width / 4) + '" cy="' + (y - 5) +
        '" rx="7" ry="3" fill="url(#protein-shading-' + missing + ')" opacity=".55"/>' +
        '<text x="' + x + '" y="' + (y + 4) + '" text-anchor="middle" font-size="13" font-weight="650">' + name + '</text>';
    }
    const helix = [[], []];
    for (let x = forkX; x <= 578; x += 4) {
      const offset = 21 * Math.cos((x - forkX) * Math.PI / 42);
      helix[0].push(x + " " + (116 - offset));
      helix[1].push(x + " " + (116 + offset));
      if ((x - forkX) % 12 === 0) {
        drawing += path("M" + x + " " + (116 - offset) + " V" + (116 + offset),
          bases[((x - forkX) / 12) % bases.length], 5, 'stroke-linecap="round"');
      }
    }
    drawing += strand("M" + helix[0].join(" L"), "#436985") +
      strand("M" + helix[1].join(" L"), "#7497af");

    if (step) {
      const top = (x) => x <= 270 ? 49 : 49 + (x - 270) * 46 / 148;
      const bottom = (x) => 232 - top(x);
      const stretches = [];
      if (step === 2 || step === 3) {
        stretches.push([55, 80, top, primer], [166, 195, bottom, primer], [275, 300, bottom, primer]);
      }
      if (step === 3) {
        stretches.push([80, 352, top, copied], [80, 166, bottom, copied], [205, 275, bottom, copied]);
      }
      if (step >= 4) {
        stretches.push([55, 352, top, copied]);
        if (step === 4) stretches.push([48, 195, bottom, copied], [205, 300, bottom, copied]);
        else stretches.push([48, 300, bottom, copied]);
      }
      drawing += strand("M40 49 H270 L418 95", "#436985") +
        strand("M40 183 H270 L418 137", "#7497af");
      for (let x = 49; x < 412; x += 12) {
        const base = bases[Math.floor(x / 12) % bases.length];
        for (const [edge, direction] of [[top, 1], [bottom, -1]]) {
          const paired = stretches.some(([start, end, line]) => edge === line && x >= start && x <= end);
          drawing += path("M" + x + " " + edge(x) + " v" + direction * (paired ? 18 : 9),
            base, 4, 'stroke-linecap="round"');
        }
      }
      for (const [start, end, edge, color] of stretches) {
        const offset = edge === top ? 18 : -18;
        const segment = "M" + start + " " + (edge(start) + offset) +
          (start < 270 && end > 270 ? " H270" : "") + " L" + end + " " + (edge(end) + offset);
        drawing += color === primer ? path(segment, primer, 6, 'stroke-dasharray="5 3"') : strand(segment, "#159481");
      }
      drawing += label(45, 29, "Leading Strand Template") + label(45, 211, "Lagging Strand Template") +
        label(435, 52, missing ? "Fork Stalled" : "Fork Moves →");
      drawing += protein(410, 116, "Helicase", "#e6d3f1");
      if (step === 1) {
        if (missing !== "topoisomerase") drawing += protein(527, 161, "Topoisomerase", "#d7e5f5");
        drawing += protein(203, 146, "Strand-Binding Proteins", "#d9ede1");
      }
      if (step === 2) drawing += protein(294, 122, "Primase", "#fae1bb");
      if (step === 3) {
        drawing += protein(345, 105, "DNA Polymerase", "#d9ede1");
        drawing += label(115, 104, "DNA Grows →", 16) + label(57, 135, "← DNA Grows in Fragments", 16);
      }
      if (step === 4) drawing += label(130, 142, "Break in Backbone", 16);
      if (step === 5) drawing += protein(198, 135, "Ligase", "#fae1bb");
    }
    const endX = forkX + 4 * Math.floor((578 - forkX) / 4);
    const endOffset = 21 * Math.cos((endX - forkX) * Math.PI / 42);
    drawing += label(9, step ? 54 : 100, "3′") + label(9, step ? 185 : 139, "5′") +
      label(endX + 8, 120 - endOffset, "5′") + label(endX + 8, 120 + endOffset, "3′");
    return svg(620, 224, steps[step][0] + ". See the description near the diagram.", drawing);
  }

  function render(step) {
    get("fork-picture").innerHTML = forkDiagram(step);
    get("fork-step").innerHTML = '<strong>Step ' + (step + 1) + " of " + steps.length +
      " · " + steps[step][0] + "</strong><br>" + steps[step][1];
  }
  wireSteps("prev-step", "next-step", "reset-fork", steps.length, render);

  const outcomes = {
    helicase: "Without helicase, the fork stalls because new bases stay paired.",
    primase: "Without primase, DNA polymerase lacks new primers with a 3′ end to extend.",
    polymerase: "Without DNA polymerase, new DNA strands cannot be extended.",
    ligase: "Without ligase, fragments may be made, but breaks in the backbone stay open.",
    topoisomerase: "Without topoisomerase, twisting builds up ahead of the moving fork and can stall it."
  };
  const failureStages = { helicase: 0, primase: 1, polymerase: 2, ligase: 4, topoisomerase: 1 };
  const result = get("enzyme-result");
  const form = get("enzyme-form");
  const enzyme = get("enzyme");
  const feedback = get("enzyme-feedback");
  const answers = form.querySelector("fieldset");
  const options = [...answers.querySelectorAll("label")];
  function shuffleEnzymeAnswers() {
    for (const option of shuffled(options)) answers.append(option);
  }
  shuffleEnzymeAnswers();
  enzyme.addEventListener("change", () => {
    form.reset();
    shuffleEnzymeAnswers();
    feedback.textContent = "";
    result.hidden = true;
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const match = new FormData(form).get("prediction") === enzyme.value;
    result.hidden = !match;
    if (match) get("enzyme-diagram").innerHTML = forkDiagram(failureStages[enzyme.value], enzyme.value);
    feedback.textContent = match
      ? "Correct. " + outcomes[enzyme.value]
      : "Try again. Revisit the enzyme’s job in the steps above, then predict what fails without it.";
  });
}

function setupComparison() {
  const positions = [63, 160, 257];
  function diamond(x, y) {
    return '<rect x="' + (x - 5) + '" y="' + (y - 5) +
      '" width="10" height="10" fill="' + origin + '" transform="rotate(45 ' + x + " " + y + ')"/>';
  }
  function render(step) {
    const active = step > 0 && step < 4;
    let ring = "";
    let line = "";
    for (let i = 0; i < 36; i++) {
      const angle = i * Math.PI / 18;
      const point = radius => (160 + radius * Math.sin(angle)) + " " + (88 - radius * Math.cos(angle));
      ring += path("M" + point(54) + " L" + point(64), "#9ebbd0", 2);
    }
    for (const radius of [54, 64]) {
      ring += '<circle cx="160" cy="88" r="' + radius + '" fill="none" stroke="' +
        original + '" stroke-width="3"/>';
    }
    for (let x = 18; x < 305; x += 6) line += path("M" + x + " 83 V93", "#9ebbd0", 2);
    line += path("M15 83 H305 M15 93 H305", original, 3);
    if (step === 4) {
      ring += '<circle cx="160" cy="88" r="59" fill="none" stroke="' + copied + '" stroke-width="7"/>';
      line += path("M15 77 H305 M15 99 H305", copied, 4);
    }
    if (active) {
      const angle = step * Math.PI / 4;
      const x = 59 * Math.sin(angle);
      const y = 88 - 59 * Math.cos(angle);
      ring += path("M " + (160 - x) + " " + y + " A 59 59 0 " + (step > 2 ? 1 : 0) +
        " 1 " + (160 + x) + " " + y, copied, 7);
      ring += dot(160 - x, y) + dot(160 + x, y);
      for (const pos of positions) {
        const distance = step * 12;
        line += path("M " + (pos - distance) + " 88 Q " + pos + " " + (88 - distance) + " " +
          (pos + distance) + " 88 Q " + pos + " " + (88 + distance) + " " +
          (pos - distance) + " 88", copied, 4);
        line += dot(pos - distance, 88) + dot(pos + distance, 88);
      }
    }
    ring += diamond(160, 29);
    for (const pos of positions) line += diamond(pos, 88);
    get("circle-model").innerHTML = svg(320, 174, "Circular chromosome with one origin. See the progress description below.", ring);
    get("line-model").innerHTML = svg(320, 174, "Linear chromosome with three example origins. See the progress description below.", line);
    const messages = [
      "Ready to copy. Find the origin in the circle and the three example origins on the line.",
      "Copying begins. Two forks move away from the bacterial origin. In the linear model, two forks move away from each illustrated origin.",
      "The bacterial forks move around opposite sides of the circle. Multiple sections of the linear chromosome are copied at the same time.",
      "The bacterial forks approach one another. Neighboring forks on the linear model approach one another, and the outer forks approach the ends.",
      "Copying complete. The bacterial forks met around the circle. On the linear chromosome, neighboring forks met and copying reached both ends."
    ];
    get("compare-status").textContent = "Step " + (step + 1) + " of 5 · " + messages[step];
  }
  wireSteps("compare-prev", "compare-next", "compare-reset", 5, render);
}

function setupEscape() {
  const clues = [
    {
      title: "The Template Lock",
      question: "What new strand pairs with 3′–T A C G–5′?",
      choices: ["5′–T A C G–3′", "5′–A T G C–3′", "5′–A U G C–3′"],
      correct: 1,
      hint: "Pair A with T and C with G. Start at the left end.",
      explanation: "Each base guides which new base is added. The 5′ end of the new strand lines up with the template’s 3′ end."
    },
    {
      title: "The Enzyme Lock",
      question: "The lagging-strand fragments are made, but breaks in the DNA backbone stay open. Which enzyme is missing?",
      choices: ["Helicase", "Primase", "Ligase"],
      correct: 2,
      hint: "Look for the enzyme that seals the breaks after DNA fills the gaps.",
      explanation: "Ligase seals breaks in the backbone, joining the fragments into a continuous strand."
    },
    {
      title: "The Chromosome Lock",
      question: "How do multiple origins help copy a long linear chromosome?",
      choices: ["Different sections can be copied at the same time.", "Each fork copies in both directions by itself.", "They remove the ends of the chromosome."],
      correct: 0,
      hint: "Watch what happens in separate parts of the linear model after one step.",
      explanation: "Multiple origins let forks copy different parts of the chromosome at the same time."
    }
  ];
  const locks = get("locks");
  let solved;

  function reset() {
    solved = new Set();
    get("lock-count").textContent = "0 of 3 locks open.";
    get("unlocked").hidden = true;
    locks.replaceChildren();
    for (const [index, clue] of clues.entries()) {
      const form = document.createElement("form");
      form.className = "lock";
      form.innerHTML = "<h3>" + clue.title + "</h3><fieldset><legend>" + clue.question +
        "</legend>" + shuffled(clue.choices.entries()).map(([number, choice]) =>
          '<label><input required type="radio" name="answer" value="' + number + '"> ' + choice + "</label>"
        ).join("") + '</fieldset><details><summary>Show a Hint</summary><p>' + clue.hint +
        '</p></details><button class="primary">Try lock</button><p class="feedback" role="status"></p>';
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const feedback = form.querySelector(".feedback");
        const answer = new FormData(form).get("answer");
        if (answer !== String(clue.correct)) {
          feedback.textContent = "Still locked. Try the hint, then choose again.";
          return;
        }
        solved.add(index);
        feedback.textContent = "Lock open. " + clue.explanation;
        feedback.classList.add("success");
        form.querySelector("fieldset").disabled = true;
        form.querySelector("button").disabled = true;
        feedback.tabIndex = -1;
        feedback.focus();
        get("lock-count").textContent = solved.size + " of 3 locks open.";
        get("unlocked").hidden = solved.size < clues.length;
      });
      locks.append(form);
    }
  }

  get("reset-locks").addEventListener("click", () => {
    reset();
    locks.querySelector("input").focus();
  });
  reset();
}

if (get("builder")) setupBuilder();
if (get("fork-picture")) setupReplication();
if (get("circle-model")) setupComparison();
if (get("locks")) setupEscape();
