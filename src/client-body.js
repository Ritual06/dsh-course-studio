/**
 * DSH Course Studio
 * 普通聊天消息里的 enhance-lesson JSON 围栏 → 单栏讲义与过程步骤
 * 所有交互都发生在本机浏览器内存；不直接判分、不改写学习记录。
 */
function createPlugin(require) {
  const React = require('react');
  const { useState, useRef, useEffect, useMemo } = React;
  const h = React.createElement;

  const CSS_LEGACY = `

.csl-root{display:block;width:100%;max-width:none;margin:0;padding:0;border-radius:0;background:#181818;color:#eee;color-scheme:dark;font:15px/1.75 system-ui,"Microsoft YaHei","Microsoft YaHei UI",sans-serif;text-align:left;position:relative;isolation:isolate}
.csl-paper{width:100%;max-width:760px;margin:0 auto;padding:20px 25px 44px}
.csl-root *{box-sizing:border-box}
.csl-shell{background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible}
.csl-orb{display:none}
.csl-hero{display:flex;flex-direction:column;padding:0;border:0;overflow:visible}
.csl-eyebrow{order:2;margin:0 0 4px;color:#aaa;font-size:12px;font-weight:400;letter-spacing:0;text-transform:none}
.csl-eyebrow:before{content:"●";margin-right:6px;color:var(--csl-a)}
.csl-dot{display:none}
.csl-title{order:1;margin:20px 0 4px;padding:0;color:#eee;font-size:24px;line-height:1.45;font-weight:700;letter-spacing:0;-webkit-text-fill-color:#eee}
.csl-subtitle{order:3;margin:0;padding:0;color:#eee;font-size:15px;line-height:1.75;max-width:none;white-space:pre-wrap}
.csl-tags{display:none}
.csl-body{padding:0}
.csl-overview{display:block}
.csl-panel{background:transparent;border:0;border-radius:0;box-shadow:none}
.csl-kicker{display:block;margin:20px 0 8px;color:#eee;font-size:19px;line-height:1.5;font-weight:700;letter-spacing:0;text-transform:none}
.csl-kicker svg{display:none}
.csl-thesis{padding:0;overflow:visible}
.csl-thesis:before{display:none}
.csl-thesis-text{margin:0;color:#eee;font-size:15px;line-height:1.75;font-weight:400;white-space:pre-wrap}
.csl-formula{padding:0;overflow:visible}
.csl-formula .csl-kicker{color:#eee}
.csl-formula-expr{display:block;margin:24px auto;color:#eee;font:italic 21px Georgia,"Times New Roman",serif;line-height:1.6;font-weight:400;text-align:center;white-space:pre-wrap;overflow-wrap:anywhere}
.csl-formula-note{margin:0;color:#eee;font-size:15px;line-height:1.75;white-space:pre-wrap}
.csl-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px;margin-top:10px;color:#aaa;font-size:12px}
.csl-legend b{color:#ddd;font-weight:600;margin-right:5px}
.csl-points{display:block;margin:0}
.csl-point{display:block;margin:0;padding:0;border:0;background:transparent}
.csl-point-icon{display:none}
.csl-point-copy{display:block}
.csl-point-title{margin:20px 0 8px;color:#eee;font-size:19px;line-height:1.5;font-weight:700;letter-spacing:0}
.csl-point-text{margin:0;color:#eee;font-size:15px;line-height:1.75;white-space:pre-wrap}
.csl-steps{display:flex;flex-direction:column;gap:9px;margin:9px 0 0;padding:0;list-style:none}
.csl-step{display:flex;align-items:flex-start;gap:9px}
.csl-step-no{flex:0 0 auto;min-width:17px;color:var(--csl-a);font-size:15px;line-height:1.75;font-weight:650;font-variant-numeric:tabular-nums}
.csl-step-copy{flex:1;min-width:0}
.csl-step-text{display:block;color:#eee;font-size:15px;line-height:1.75;white-space:pre-wrap}
.csl-step-math{display:block;margin-top:2px;color:#dceaf0;font:14px/1.8 "Cascadia Mono",Consolas,"Courier New",monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.csl-point-conclusion{margin:10px 0 0;color:#f4f4f4;font-size:15px;line-height:1.75;font-weight:600;white-space:pre-wrap}
.csl-trap{display:block;margin:16px 0 0;padding:0;border:0;border-radius:0;background:transparent;color:#eee}
.csl-trap-icon{display:none}
.csl-trap-title{display:inline;color:#efa24c;font-size:15px;line-height:1.75;font-weight:650}
.csl-trap-title:after{content:"："}
.csl-trap-text{display:inline;color:#eee;font-size:15px;line-height:1.75;white-space:pre-wrap}
.csl-lab{display:block;margin:28px 0 0;padding:20px 0 0;border:0;border-top:1px solid #303030;border-radius:0;background:transparent;box-shadow:none;overflow:visible}
.csl-lab-head{display:block;padding:0}
.csl-lab-heading{display:block}
.csl-lab-badge{display:none}
.csl-lab-title{margin:0;color:#eee;font-size:19px;font-weight:700;line-height:1.5}
.csl-lab-hint{margin:2px 0 8px;color:#aaa;font-size:12px;line-height:1.75}
.csl-live{display:none}
.csl-lab-grid{display:flex;flex-direction:column;gap:12px;padding:0}
.csl-scene-wrap,.csl-plot-wrap{display:block;padding:0;border:0;border-radius:0;background:transparent}
.csl-mini-label{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 6px;color:#aaa;font-size:12px;font-weight:400;letter-spacing:0}
.csl-scene{display:flex;gap:2px;height:38px;align-items:stretch;border-radius:5px;overflow:hidden}
.csl-chip{position:relative;flex:1 1 0;min-width:0;border:0;border-radius:0;box-shadow:none}
.csl-chip.clipped,.csl-chip.clip-high{box-shadow:inset 0 0 0 2px #efa24c}
.csl-chip.clip-low{box-shadow:inset 0 0 0 2px #8ab4d8}
.csl-chip-x{position:absolute;right:4px;top:4px;width:16px;height:16px;display:grid;place-items:center;border-radius:3px;background:#efa24c;color:#181818;font-size:10px;font-weight:750}
.csl-chip.clip-low .csl-chip-x{background:#8ab4d8;color:#181818}
.csl-scene-ticks{display:flex;gap:2px;margin-top:5px}
.csl-scene-tick{flex:1 1 0;min-width:0;text-align:center;color:#aaa;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums}
.csl-curve{display:block;width:100%;max-width:none;height:auto}
.csl-controls{padding:14px 0 0}
.csl-readout-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:0 0 3px}
.csl-ev{display:flex;align-items:baseline;gap:5px}
.csl-ev-number{color:#eee;font:650 22px/1.4 system-ui,"Microsoft YaHei",sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums;text-shadow:none}
.csl-ev-unit{color:#bcbcbc;font-size:13px;font-weight:400;letter-spacing:0}
.csl-mult{color:#bcbcbc;font-size:13px;font-variant-numeric:tabular-nums}
.csl-mult b{color:#eee;font-weight:650}
.csl-reset{appearance:none;margin-left:auto;padding:4px 13px;border:1px solid #505050;border-radius:20px;background:#424242;color:#eee;font:inherit;font-size:13px;line-height:1.6;cursor:pointer}
.csl-reset:hover{border-color:#707070;color:#fff}
.csl-range-wrap{padding:0}
.csl-range{-webkit-appearance:auto;appearance:auto;width:100%;height:auto;margin:7px 0 5px;accent-color:#fff;cursor:pointer}
.csl-ticks{display:flex;justify-content:space-between;gap:6px;padding:0;color:#aaa;font-size:12px;line-height:1.2;font-variant-numeric:tabular-nums}
.csl-status-row{padding:8px 0 0}
.csl-status{display:block;padding:0;border:0;border-radius:0;background:transparent;color:#bcbcbc;font-size:12px;line-height:1.75}
.csl-status.warn{border:0;background:transparent;color:#efb06a}
.csl-status-icon{display:none}
.csl-status strong{color:inherit}
.csl-quiz{display:block;margin:28px 0 0;padding:20px 0 0;border:0;border-top:1px solid #303030;border-radius:0;background:transparent;overflow:visible}
.csl-quiz-head{display:block;padding:0 0 6px}
.csl-quiz-badge{display:none}
.csl-quiz-title{margin:0;color:#eee;font-size:19px;font-weight:700;line-height:1.5}
.csl-quiz-prompt{margin:4px 0 0;color:#bcbcbc;font-size:13px;line-height:1.75;white-space:pre-wrap}
.csl-questions{display:flex;flex-direction:column;gap:24px;padding:0}
.csl-question{display:block;margin:0;padding:0;border:0;border-radius:0;background:transparent}
.csl-question-meta{display:flex;align-items:center;gap:7px;margin:0 0 7px}
.csl-qno{display:inline;width:auto;height:auto;padding:0;border:0;border-radius:0;background:transparent;color:#eee;font-size:15px;font-weight:650;font-variant-numeric:tabular-nums}
.csl-qno:after{content:"."}
.csl-qtype{display:inline;padding:0;border:0;border-radius:0;color:#aaa;font-size:12px;font-weight:400;letter-spacing:0}
.csl-qprompt{margin:0 0 10px;color:#eee;font-size:15px;line-height:1.75;font-weight:400;white-space:pre-wrap}
.csl-options{display:flex;flex-direction:column;gap:7px}
.csl-opt{appearance:none;display:flex;align-items:flex-start;gap:4px;width:100%;margin:0;padding:7px 11px;border:1px solid #393939;border-radius:8px;background:#242424;color:#eee;font:inherit;font-size:15px;line-height:1.75;text-align:left;cursor:pointer}
.csl-opt:hover{border-color:#686868;background:#2c2c2c}
.csl-opt:active{background:#353535}
.csl-opt-key{flex:0 0 auto;display:inline-flex;align-items:center;gap:7px;width:auto;height:auto;padding:0;border:0;border-radius:0;background:transparent;color:inherit;font-size:inherit;font-weight:400;line-height:inherit}
.csl-opt-key:before{content:"";display:inline-block;flex:0 0 auto;width:12px;height:12px;border:1px solid #999;border-radius:50%;background:transparent}
.csl-opt[role="checkbox"] .csl-opt-key:before{border-radius:2px}
.csl-opt-key:after{content:"."}
.csl-opt.is-selected{border-color:#32a8cc;background:#25434d;color:#eee;box-shadow:none}
.csl-opt.is-selected .csl-opt-key:before{border-color:#32a8cc;background:#32a8cc;box-shadow:inset 0 0 0 2px #25434d}
.csl-opt-text{flex:1;min-width:0}
.csl-num-input{appearance:none;width:100%;max-width:none;margin:0;padding:8px 10px;border:1px solid #777;border-radius:6px;background:#232323;color:#eee;font:inherit;font-size:15px;line-height:1.75;outline:none}
.csl-num-input:focus{border-color:#32a8cc}
.csl-num-input::placeholder{color:#888}
.csl-quiz-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:20px;padding:14px 0 0;border-top:1px solid #303030}
.csl-draft{flex:1;min-width:220px;color:#aaa;font-size:12px;line-height:1.75}
.csl-draft b{color:#ddd;font-weight:650}
.csl-answer-preview{display:block;margin-top:2px;color:#ddd;font-variant-numeric:tabular-nums;word-break:break-word}
.csl-submit{appearance:none;padding:4px 13px;border:1px solid #32a8cc;border-radius:20px;background:#226176;color:#eee;font:inherit;font-size:15px;font-weight:400;line-height:1.75;white-space:nowrap;cursor:pointer}
.csl-submit:hover:not(:disabled){background:#2a728b}
.csl-submit:disabled{opacity:.42;cursor:not-allowed}
.csl-submit svg{display:none}
.csl-foot{display:none}
.csl-loading{display:block;max-width:760px;margin:0 auto;padding:20px 25px;background:#181818;color:#aaa;font:15px/1.75 system-ui,"Microsoft YaHei",sans-serif}
.csl-loading i{display:none}
@media (max-width:680px){.csl-paper{padding:18px 20px 36px}.csl-title{font-size:22px}.csl-opt{padding:7px 9px}}
`;

  const CSS = `
.csl-root{
  --csl-ink:#ece7dd;--csl-strong:#f4efe5;--csl-muted:#a5adb5;--csl-line:rgba(226,232,238,.095);
  --csl-blue:#8db8d5;--csl-red:#dd989e;
  display:block;width:100%;max-width:none;margin:0;padding:0;border:0;border-radius:0;
  color:var(--csl-ink);color-scheme:dark;text-align:left;position:relative;isolation:isolate;
  background:radial-gradient(900px 360px at 18% -12%,rgba(112,155,177,.085),transparent 68%),#181818;
  font:16px/1.88 "Noto Sans SC","Source Han Sans SC","Microsoft YaHei UI","Microsoft YaHei",system-ui,sans-serif;
  -webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;
}
.csl-root *{box-sizing:border-box}
.csl-paper{width:100%;max-width:820px;margin:0 auto;padding:36px 36px 48px}
.csl-shell{background:transparent;border:0;border-radius:0;box-shadow:none;overflow:visible}
.csl-hero{display:flex;flex-direction:column;padding:0 0 29px;margin:0 0 31px;border:0;border-bottom:1px solid var(--csl-line)}
.csl-eyebrow{order:1;display:flex;align-items:center;gap:10px;margin:0 0 14px;color:var(--csl-a);font-size:12.5px;line-height:1.6;font-weight:650;letter-spacing:.12em;text-transform:none}
.csl-eyebrow:before{content:"";display:inline-block;flex:0 0 auto;width:24px;height:1px;background:currentColor;opacity:.82}
.csl-title{order:2;margin:0 0 11px;padding:0;color:var(--csl-strong);font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:32px;line-height:1.45;font-weight:650;letter-spacing:-.012em;text-wrap:balance;-webkit-text-fill-color:var(--csl-strong)}
.csl-subtitle{order:3;margin:0;color:#adb5bd;font-size:16.5px;line-height:1.9;letter-spacing:.008em;max-width:720px;white-space:pre-wrap}
.csl-body{display:block}
.csl-overview,.csl-points{display:block}
.csl-panel{background:transparent;border:0;border-radius:0;box-shadow:none}

.csl-kicker{display:block;margin:0 0 10px;color:var(--csl-a);font-family:inherit;font-size:12.5px;line-height:1.7;font-weight:650;letter-spacing:.11em;text-transform:none}
.csl-thesis{position:relative;margin:0 0 10px;padding:0 0 0 22px;border:0;border-left:2px solid var(--csl-a);overflow:visible}
.csl-thesis:before{display:none}
.csl-thesis .csl-kicker{color:var(--csl-a);margin-bottom:8px}
.csl-thesis-text{margin:0;color:var(--csl-strong);font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:19px;line-height:1.95;font-weight:500;letter-spacing:.008em;white-space:pre-wrap}

.csl-formula{margin:34px 0 0;padding:0;overflow:visible}
.csl-formula .csl-kicker{color:var(--csl-a);margin-bottom:11px}
.csl-formula-expr{display:block;margin:0;padding:27px 26px 25px;background:linear-gradient(180deg,#1f2226 0%,#1c1e22 100%);border:1px solid var(--csl-line);border-radius:18px;color:var(--csl-strong);text-align:center;white-space:normal;overflow-x:auto;overflow-y:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.045),0 16px 38px rgba(0,0,0,.16);scrollbar-width:thin}
.csl-formula-expr .csl-math-display{display:block;padding:2px 0}
.csl-formula-expr .csl-math-display+.csl-math-display{margin-top:10px;padding-top:13px;border-top:1px solid rgba(226,232,238,.07)}
.csl-formula-expr .katex-display{margin:0;text-align:center}
.csl-formula-expr .katex{font-size:1.42em;color:var(--csl-strong)}
.csl-formula-note{margin:16px 4px 0;color:#e5e0d8;font-size:16px;line-height:1.95;white-space:pre-wrap}
.csl-legend{display:flex;flex-wrap:wrap;justify-content:center;gap:7px 24px;margin-top:15px;color:var(--csl-muted);font-size:13.5px;line-height:1.75}
.csl-legend b{color:#dbe5ec;font-weight:650;margin-right:6px}
.csl-legend .csl-symbol sub{font-size:.72em;vertical-align:-.24em;line-height:0}
.csl-legend .csl-symbol .katex{font-size:1.06em;color:inherit}

.csl-points{display:block;margin:0}
.csl-point{display:block;margin:0;padding:36px 0 0;border:0;border-top:1px solid var(--csl-line);background:transparent}
.csl-points>.csl-point:first-child{margin-top:35px}
.csl-point+.csl-point{margin-top:39px}
.csl-point-head{display:flex;align-items:flex-start;gap:14px;margin:0 0 15px}
.csl-point-index{flex:0 0 auto;padding-top:6px;color:var(--csl-a);font:500 12px/1.8 "Cascadia Mono",Consolas,"SFMono-Regular",monospace;letter-spacing:.08em;font-variant-numeric:tabular-nums}
.csl-point-copy{display:block}
.csl-point-title{margin:0;color:var(--csl-strong);font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:22.5px;line-height:1.58;font-weight:600;letter-spacing:.002em;text-wrap:balance}
.csl-point>.csl-point-copy>.csl-point-text{margin:0;color:var(--csl-ink);font-size:16.25px;line-height:2.02;letter-spacing:.012em;white-space:pre-wrap}
.csl-point-index+.csl-point-title{align-self:flex-start}
.csl-point-text{color:var(--csl-ink);font-size:16.25px;line-height:2.02;letter-spacing:.012em;white-space:pre-wrap}
.csl-point-text+p,.csl-point>.csl-point-copy>.csl-point-conclusion{margin-top:18px}
.csl-steps{display:flex;flex-direction:column;gap:16px;margin:23px 0 0;padding:0;list-style:none}
.csl-step{display:grid;grid-template-columns:29px minmax(0,1fr);align-items:start;gap:14px}
.csl-step-no{display:grid;place-items:center;width:28px;height:28px;margin-top:4px;border:1px solid rgba(190,203,214,.24);border-radius:50%;background:rgba(255,255,255,.022);color:var(--csl-a);font:600 12px/1 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums}
.csl-step-copy{display:block;min-width:0}
.csl-step-text{display:block;color:var(--csl-ink);font-size:16.25px;line-height:2.02;letter-spacing:.012em;white-space:pre-wrap}
.csl-step-math{display:block;margin-top:9px;padding:13px 18px 12px;border:0;border-left:2px solid rgba(168,191,205,.32);border-radius:3px 12px 12px 3px;background:rgba(255,255,255,.032);color:var(--csl-strong);font-size:15px;line-height:1.9;white-space:normal;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}
.csl-step-math .katex-display{margin:0;text-align:left}
.csl-step-math .katex{font-size:1.06em;color:var(--csl-strong)}
.csl-step-math.is-fallback{font:14.5px/1.9 "Cascadia Mono",Consolas,"Courier New",monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.csl-point-conclusion{margin:20px 0 0;padding:0 0 0 18px;border-left:2px solid var(--csl-a);color:#f2ecdf;font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:16.5px;line-height:1.95;font-weight:500;letter-spacing:.008em;white-space:pre-wrap}

.csl-figure{display:block;margin:24px 0 4px;padding:0;border:1px solid rgba(226,232,238,.09);border-radius:16px;background:#0d1117;overflow:hidden;box-shadow:0 18px 42px rgba(0,0,0,.25),inset 0 1px 0 rgba(255,255,255,.04)}
.csl-point>.csl-figure{margin-top:26px}
.csl-figure img{display:block;width:100%;height:auto;max-width:100%;border:0}
.csl-figure figcaption{display:block;margin:0;padding:11px 17px 12px;border-top:1px solid rgba(226,232,238,.08);background:#191c20;color:#aeb7bf;font-size:13px;line-height:1.78;letter-spacing:.015em}
.csl-figure figcaption:empty{display:none}

.csl-trap{display:block;margin:38px 0 0;padding:22px 24px 23px;border:0;border-left:2px solid #c78389;border-radius:3px 14px 14px 3px;background:linear-gradient(100deg,rgba(212,127,134,.095),rgba(212,127,134,.018) 78%);color:#f0e1df}
.csl-trap-title{display:block;margin:0 0 7px;color:#e2a0a5;font-size:12.5px;line-height:1.7;font-weight:650;letter-spacing:.12em}
.csl-trap-text{display:block;margin:0;color:#efdedd;font-size:16px;line-height:1.98;letter-spacing:.012em;white-space:pre-wrap}
.csl-trap .csl-figure{border-color:rgba(221,152,158,.16);background:#171416}
.csl-trap .csl-figure figcaption{border-top-color:rgba(221,152,158,.13);background:#1b1719;color:#bcaeb0}

.csl-sem-blue{color:var(--csl-blue);font-weight:600;text-decoration:underline;text-decoration-color:rgba(141,184,213,.38);text-decoration-thickness:1px;text-underline-offset:4px}
.csl-sem-red{color:var(--csl-red);font-weight:600;text-decoration:underline;text-decoration-color:rgba(221,152,158,.36);text-decoration-thickness:1px;text-underline-offset:4px}
.csl-math-inline{display:inline-block;max-width:100%;margin:0 .08em;color:#f3eddf;font-size:1.06em;line-height:1.25;vertical-align:.04em;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.csl-math-inline::-webkit-scrollbar{display:none}
.csl-math-inline .katex{font-size:1em;color:inherit}
.csl-math-fallback{font:500 .92em/1.4 "Cascadia Mono",Consolas,monospace;color:#f3eddf}
.csl-point-title .csl-sem-blue,.csl-point-title .csl-sem-red{text-decoration-thickness:1px;text-underline-offset:4px}
.csl-root .katex{color:inherit}
.csl-root .katex-display>.katex>.katex-html{white-space:nowrap}
.csl-root .csl-formula-expr .katex-display>.katex:only-child{margin:0}

/* 互动实验是一块有目的的“操作台”，而不是把整篇讲义拆成一叠卡片。 */
.csl-lab{display:block;margin:38px 0 0;padding:23px 24px 21px;border:1px solid rgba(226,232,238,.09);border-radius:20px;background:linear-gradient(180deg,#1f2226 0%,#1b1d21 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.045),0 16px 38px rgba(0,0,0,.17);overflow:hidden}
.csl-lab-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:0 0 3px}
.csl-lab-heading{display:block}
.csl-lab-badge{display:none}
.csl-lab-title{margin:0;color:var(--csl-strong);font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:20px;line-height:1.55;font-weight:600}
.csl-lab-hint{margin:5px 0 0;color:#a7afb7;font-size:13px;line-height:1.8}
.csl-live{display:inline-flex;align-items:center;flex:0 0 auto;gap:6px;margin-top:4px;padding:3px 9px;border:1px solid rgba(160,191,207,.2);border-radius:999px;color:var(--csl-a);font-size:10.5px;line-height:1.7;font-weight:650;letter-spacing:.13em}
.csl-live-dot{display:inline-block;width:5px;height:5px;border-radius:50%;background:currentColor;box-shadow:0 0 7px currentColor}
.csl-lab-grid{display:flex;flex-direction:column;gap:15px;padding:13px 0 0}
.csl-scene-wrap,.csl-plot-wrap{display:block;padding:0;border:0;border-radius:0;background:transparent}
.csl-mini-label{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 6px;color:#a6aeb6;font-size:12px;line-height:1.65;font-weight:450;letter-spacing:.01em}
.csl-scene{display:flex;gap:3px;height:38px;align-items:stretch;border:1px solid rgba(255,255,255,.07);border-radius:8px;overflow:hidden}
.csl-chip{position:relative;flex:1 1 0;min-width:0;border:0;border-radius:0;box-shadow:none}
.csl-chip.clipped,.csl-chip.clip-high{box-shadow:inset 0 0 0 2px #b47c4f}
.csl-chip.clip-low{box-shadow:inset 0 0 0 2px #5985a4}
.csl-chip-x{position:absolute;right:4px;top:4px;width:16px;height:16px;display:grid;place-items:center;border-radius:3px;background:#c68d5b;color:#181818;font-size:10px;font-weight:750}
.csl-chip.clip-low .csl-chip-x{background:#7faac6;color:#161b20}
.csl-scene-ticks{display:flex;gap:3px;margin-top:6px}
.csl-scene-tick{flex:1 1 0;min-width:0;text-align:center;color:#9fa8b1;font-size:12px;line-height:1.55;font-variant-numeric:tabular-nums}
.csl-curve{display:block;width:100%;max-width:none;height:auto;border-radius:8px;background:rgba(7,10,14,.38)}
.csl-controls{padding:14px 0 0}
.csl-readout-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px 13px;margin:0 0 4px}
.csl-ev{display:flex;align-items:baseline;gap:5px}
.csl-ev-number{color:var(--csl-strong);font:650 23px/1.4 "Noto Sans SC",system-ui,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums;text-shadow:none}
.csl-ev-unit{color:#aeb7bf;font-size:12.5px;font-weight:450;letter-spacing:0}
.csl-mult{color:#aeb7bf;font-size:13px;font-variant-numeric:tabular-nums}
.csl-mult b{color:var(--csl-strong);font-weight:650}
.csl-reset{appearance:none;margin-left:auto;padding:5px 13px;border:1px solid rgba(192,207,217,.25);border-radius:999px;background:rgba(255,255,255,.028);color:#d9e0e5;font:inherit;font-size:12.5px;line-height:1.65;cursor:pointer;transition:border-color .16s,background .16s,color .16s}
.csl-reset:hover{border-color:rgba(192,207,217,.45);background:rgba(255,255,255,.06);color:#fff}
.csl-range-wrap{padding:0}
.csl-range{-webkit-appearance:auto;appearance:auto;width:100%;height:auto;margin:8px 0 5px;accent-color:var(--csl-a);cursor:pointer}
.csl-ticks{display:flex;justify-content:space-between;gap:6px;padding:0;color:#919ba5;font-size:12px;line-height:1.2;font-variant-numeric:tabular-nums}
.csl-status-row{padding:10px 0 0}
.csl-status{display:block;padding:0;border:0;border-radius:0;background:transparent;color:#b6bec6;font-size:12.5px;line-height:1.8}
.csl-status.warn{border:0;background:transparent;color:#e3b081}
.csl-status-icon{display:none}
.csl-status strong{color:inherit}

/* 测验保持同一张纸上的文字节奏，不给每题套盒子。 */
.csl-quiz{display:block;margin:39px 0 0;padding:31px 0 0;border:0;border-top:1px solid var(--csl-line);border-radius:0;background:transparent;overflow:visible}
.csl-quiz-head{display:block;padding:0 0 7px}
.csl-quiz-badge{display:none}
.csl-quiz-title{margin:0;color:var(--csl-strong);font-family:"Noto Serif SC","Source Han Serif SC","Songti SC","STSong",Georgia,serif;font-size:22px;line-height:1.58;font-weight:600}
.csl-quiz-prompt{margin:7px 0 0;color:#adb6be;font-size:13.5px;line-height:1.9;white-space:pre-wrap}
.csl-questions{display:flex;flex-direction:column;gap:30px;padding:21px 0 0}
.csl-question{display:block;margin:0;padding:0;border:0;border-radius:0;background:transparent}
.csl-question-meta{display:flex;align-items:baseline;gap:8px;margin:0 0 7px}
.csl-qno{display:inline;width:auto;height:auto;padding:0;border:0;border-radius:0;background:transparent;color:var(--csl-strong);font:600 16px/1.75 "Noto Sans SC",system-ui,sans-serif;font-variant-numeric:tabular-nums}
.csl-qno:after{content:"."}
.csl-qtype{display:inline;padding:0;border:0;border-radius:0;color:#929ba4;font-size:12px;font-weight:450;letter-spacing:.06em}
.csl-qprompt{margin:0 0 12px;color:#efeae0;font-size:16.25px;line-height:1.98;font-weight:400;letter-spacing:.008em;white-space:pre-wrap}
.csl-options{display:flex;flex-direction:column;gap:5px}
.csl-opt{appearance:none;display:flex;align-items:flex-start;gap:6px;width:100%;margin:0;padding:9px 12px;border:1px solid transparent;border-radius:10px;background:rgba(255,255,255,.018);color:#dcd9d2;font:inherit;font-size:16px;line-height:1.9;text-align:left;cursor:pointer;transition:background .15s,border-color .15s,color .15s}
.csl-opt:hover{border-color:rgba(207,219,228,.15);background:rgba(255,255,255,.045);color:#f4efe5}
.csl-opt:active{background:rgba(255,255,255,.075)}
.csl-opt-key{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;width:auto;height:auto;padding:0;border:0;border-radius:0;background:transparent;color:inherit;font-size:inherit;font-weight:500;line-height:inherit}
.csl-opt-key:before{content:"";display:inline-block;flex:0 0 auto;width:12px;height:12px;border:1px solid #7e8b95;border-radius:50%;background:transparent}
.csl-opt[role="checkbox"] .csl-opt-key:before{border-radius:2.5px}
.csl-opt-key:after{content:"."}
.csl-opt.is-selected{border-color:rgba(141,184,213,.55);background:rgba(100,154,182,.14);color:#f2f6f8}
.csl-opt.is-selected .csl-opt-key:before{border-color:var(--csl-blue);background:var(--csl-blue);box-shadow:inset 0 0 0 2px #1d3038}
.csl-opt-text{flex:1;min-width:0}
.csl-num-input{appearance:none;width:100%;max-width:none;margin:0;padding:10px 14px;border:1px solid rgba(186,201,211,.28);border-radius:10px;background:rgba(255,255,255,.025);color:#f1ece2;font:inherit;font-size:16px;line-height:1.75;outline:none;transition:border-color .15s,background .15s}
.csl-num-input:focus{border-color:var(--csl-a);background:rgba(255,255,255,.04)}
.csl-num-input::placeholder{color:#88929b}
.csl-quiz-foot{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;margin-top:24px;padding:17px 0 0;border-top:1px solid var(--csl-line)}
.csl-draft{flex:1;min-width:220px;color:#aab3bb;font-size:13.5px;line-height:1.85}
.csl-draft b{color:#e8e2d8;font-weight:650}
.csl-answer-preview{display:block;margin-top:2px;color:#d7dee4;font-variant-numeric:tabular-nums;word-break:break-word}
.csl-submit{appearance:none;padding:9px 20px;border:1px solid #3b9ab1;border-radius:999px;background:#246071;color:#f3fbfd;font:inherit;font-size:14px;font-weight:550;line-height:1.65;white-space:nowrap;cursor:pointer;box-shadow:0 7px 19px rgba(13,53,66,.26);transition:background .16s,border-color .16s,transform .16s}
.csl-submit:hover:not(:disabled){background:#2b7184;border-color:#56b5c9}
.csl-submit:active:not(:disabled){transform:translateY(1px)}
.csl-submit:disabled{opacity:1;background:#24292d;border-color:#48545c;color:#aeb8be;cursor:not-allowed;box-shadow:none}
.csl-submit svg{display:inline-block;vertical-align:-2px}
.csl-foot{display:none}
.csl-loading{display:block;max-width:820px;margin:0 auto;padding:24px 36px;background:#181818;color:#aab3bb;font:15px/1.75 "Noto Sans SC",system-ui,sans-serif}
.csl-loading i{display:none}
@media (max-width:680px){
  .csl-paper{padding:25px 20px 38px}
  .csl-title{font-size:26px;line-height:1.5}
  .csl-subtitle{font-size:15.5px}
  .csl-thesis-text{font-size:17.5px}
  .csl-formula-expr{padding:20px 16px;border-radius:14px}
  .csl-formula-expr .katex{font-size:1.2em}
  .csl-point-title{font-size:20.5px}
  .csl-step{grid-template-columns:26px minmax(0,1fr);gap:11px}
  .csl-step-no{width:26px;height:26px}
  .csl-trap{padding:18px 17px 19px}
  .csl-lab{padding:19px 17px 18px;border-radius:16px}
  .csl-live{display:none}
  .csl-opt{padding:8px 9px;font-size:15.5px}
}
` + (typeof KATEX_CSS === 'string' ? KATEX_CSS : '');

  // v3.11：先让人看懂，再补充细节。新版图解组件和更像现代阅读器的排版覆盖旧长文样式。
  const CSS_VISUAL = `
.csl-root{background:#181818;color:#ececec;font:16px/1.72 "Noto Sans SC","Microsoft YaHei UI","Microsoft YaHei",system-ui,-apple-system,sans-serif;letter-spacing:.003em}
.csl-paper{max-width:780px;padding:28px 28px 42px}
.csl-hero{padding-bottom:21px;margin-bottom:22px;border-bottom-color:rgba(255,255,255,.085)}
.csl-eyebrow{margin-bottom:9px;font-weight:650;font-size:12px;line-height:1.6;font-family:inherit;letter-spacing:.09em}
.csl-title{margin-bottom:7px;color:#f5f5f5;font-weight:700;font-size:28px;line-height:1.38;font-family:inherit;letter-spacing:-.012em}
.csl-subtitle{max-width:710px;color:#b2b8bd;font-size:15px;line-height:1.64}
.csl-thesis{padding:2px 0 2px 16px;margin-bottom:5px}
.csl-thesis .csl-kicker,.csl-formula .csl-kicker,.csl-kicker{font-weight:700;font-size:11.5px;line-height:1.6;font-family:inherit;letter-spacing:.09em;margin-bottom:5px}
.csl-thesis-text{font-weight:500;font-size:17px;line-height:1.62;font-family:inherit;color:#f0f2f3;letter-spacing:-.003em}
.csl-formula{margin-top:22px}
.csl-formula-expr{padding:16px 18px 15px;border-radius:12px;background:#1e2226;box-shadow:none}
.csl-formula-expr .katex{font-size:1.2em}
.csl-formula-note{margin-top:10px;color:#dfe3e6;font-size:15px;line-height:1.7}
.csl-legend{font-size:12.5px}
.csl-points>.csl-point:first-child{margin-top:24px}
.csl-point{padding-top:25px;border-top-color:rgba(255,255,255,.085)}
.csl-point+.csl-point{margin-top:25px}
.csl-point-head{align-items:center;gap:10px;margin-bottom:9px}
.csl-point-index{display:inline-grid;place-items:center;flex:0 0 auto;min-width:26px;height:23px;padding:0 6px;border:1px solid rgba(255,255,255,.15);border-radius:7px;background:rgba(255,255,255,.035);color:#9edcea;font:650 10.5px/1 "Cascadia Mono",Consolas,monospace;letter-spacing:.03em}
.csl-point-title{font-weight:650;font-size:19.5px;line-height:1.42;font-family:inherit;color:#f2f3f4;letter-spacing:-.006em}
.csl-point>.csl-point-copy>.csl-point-text,.csl-point-text{margin:0;color:#e5e7e9;font-size:16px;line-height:1.74;letter-spacing:.001em}
.csl-point-text+.csl-steps,.csl-point-text+.csl-visual,.csl-visual+.csl-steps{margin-top:15px}
.csl-steps{gap:9px;margin-top:15px}
.csl-step{grid-template-columns:24px minmax(0,1fr);gap:10px}
.csl-step-no{width:24px;height:24px;margin-top:2px;border:0;background:rgba(255,255,255,.065);color:#aeb8c0;font:600 10.5px/1 "Cascadia Mono",Consolas,monospace}
.csl-step-text{font-size:15.2px;line-height:1.68;color:#dce0e3}
.csl-step-math{margin-top:6px;padding:9px 12px;border-left:2px solid var(--csl-a);background:rgba(255,255,255,.035);border-radius:0 8px 8px 0;font-size:14.5px}
.csl-point-conclusion{margin:15px 0 0;padding:10px 13px 10px 15px;border-left:3px solid var(--csl-a);border-radius:0 10px 10px 0;background:linear-gradient(90deg,rgba(88,175,199,.12),rgba(88,175,199,.018));color:#eff7f9;font-weight:500;font-size:15px;line-height:1.66;font-family:inherit}
.csl-figure{margin:16px 0 2px;border-radius:14px;box-shadow:0 12px 28px rgba(0,0,0,.22)}
.csl-figure figcaption{padding:9px 14px 10px;font-size:12.5px;line-height:1.65}
.csl-trap{margin-top:24px;padding:15px 17px 16px;border-left-width:3px;border-radius:0 12px 12px 0}
.csl-trap-title{margin-bottom:4px;font-size:11.5px;letter-spacing:.09em}
.csl-trap-text{font-size:15.2px;line-height:1.7}
.csl-lab{margin-top:26px}
.csl-quiz{margin-top:28px;padding-top:24px}
.csl-quiz-title{font-weight:650;font-size:20px;line-height:1.4;font-family:inherit}
.csl-qprompt{font-size:15.5px;line-height:1.68}
.csl-opt{font-size:15.2px;line-height:1.66}
.csl-submit{padding:8px 18px;font-size:13.5px}

/* 图示是和正文形成问答关系的操作台，而不是一叠灰卡片。 */
.csl-visual{display:block;margin:15px 0 0;padding:15px 17px 15px;border:1px solid rgba(255,255,255,.095);border-radius:15px;background:linear-gradient(180deg,#1f262b 0%,#1a2024 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.035);overflow:hidden}
.csl-visual-head{display:block}
.csl-visual-badge{display:inline-flex;align-items:center;gap:6px;margin:0 0 6px;padding:2px 8px;border:1px solid rgba(83,195,214,.25);border-radius:999px;background:rgba(50,168,204,.105);color:#8cdeea;font-weight:650;font-size:10.5px;line-height:1.6;font-family:inherit;letter-spacing:.06em}
.csl-visual-badge:before{content:"";display:inline-block;width:5px;height:5px;border-radius:50%;background:#66d5e4;box-shadow:0 0 7px rgba(102,213,228,.65)}
.csl-visual-title{margin:0;color:#f2f5f6;font-weight:650;font-size:17px;line-height:1.42;font-family:inherit;letter-spacing:-.005em}
.csl-visual-lead{margin:4px 0 0;color:#a8b4bd;font-size:13px;line-height:1.65}

/* 时间轴：可拖动的资源甘特图。 */
.csl-tl-tools{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-top:12px;flex-wrap:wrap}
.csl-tl-clock{display:inline-flex;align-items:baseline;gap:6px;font-variant-numeric:tabular-nums}
.csl-tl-clock b{color:#f4fbfd;font-weight:650;font-size:22px;line-height:1.2;font-family:inherit;letter-spacing:-.02em}
.csl-tl-clock span{color:#adc0cb;font-size:12px}
.csl-tl-clockhint{color:#a9bdc8;font-size:12px}
.csl-tl-legend{display:flex;align-items:center;flex-wrap:wrap;gap:5px 12px;margin-top:8px;color:#c5d2da;font-size:11.5px;line-height:1.55}
.csl-tl-legend-item{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.csl-tl-legend-dot{display:inline-block;width:8px;height:8px;border-radius:3px;background:#6b7b86;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.csl-tl-legend-dot.tone-compute{background:#2995b8}.csl-tl-legend-dot.tone-io{background:#d99748}.csl-tl-legend-dot.tone-wait{background:#d85f77}.csl-tl-legend-dot.tone-system{background:#9574d5}.csl-tl-legend-dot.tone-done{background:#36ae83}.csl-tl-legend-dot.tone-idle{background:#66727c;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2)}
.csl-tl-tracks{display:flex;flex-direction:column;gap:8px;margin-top:8px}
.csl-tl-track{display:block;padding:9px 11px 9px;border:1px solid rgba(255,255,255,.065);border-radius:11px;background:rgba(255,255,255,.024)}
.csl-tl-track-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:5px}
.csl-tl-track-name{color:#e8f0f4;font-size:13px;line-height:1.55;font-weight:650}
.csl-tl-total{flex:0 0 auto;color:#77dbb3;font-weight:600;font-size:12px;line-height:1.55;font-family:inherit;font-variant-numeric:tabular-nums}
/* 时间点统一排在轨道外的标注层：上方标签居中对应竖线，互撞时自动分层，不再压住色块。 */
.csl-tl-marker-rail{position:relative;margin:1px 0 0 62px;pointer-events:none}
.csl-tl-marker-rail.is-shared{margin:2px 11px 0 73px}
.csl-tl-marker-label{position:absolute;display:inline-flex;align-items:center;height:21px;max-width:42%;overflow:hidden;padding:0 7px;border:1px solid rgba(255,142,157,.36);border-radius:6px;background:rgba(115,37,52,.42);color:#ffd4da;font-weight:600;font-size:11px;line-height:1.1;font-family:inherit;letter-spacing:.015em;text-overflow:ellipsis;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.16);transform:translateX(-50%)}
.csl-tl-marker-label.is-start{transform:none}
.csl-tl-marker-label.is-end{transform:translateX(-100%)}
.csl-tl-row{display:grid;grid-template-columns:54px minmax(0,1fr);align-items:center;gap:8px;margin-top:6px}
.csl-tl-rowlabel{overflow:hidden;color:#c8d6df;font-size:12.5px;font-weight:600;line-height:1.5;text-overflow:ellipsis;white-space:nowrap}
.csl-tl-lane{position:relative;height:32px;border-radius:6px;background:rgba(255,255,255,.042)}
.csl-tl-seg{position:absolute;top:0;display:flex;align-items:center;justify-content:center;height:32px;min-width:2px;padding:0 4px;overflow:hidden;border:1px solid transparent;border-radius:5px;color:#f6fafb;font-size:11.5px;font-weight:650;line-height:1.15;white-space:nowrap;opacity:.72;transition:opacity .16s ease,box-shadow .16s ease,filter .16s ease}
.csl-tl-seg.is-active{opacity:1;z-index:2;box-shadow:0 0 0 1px rgba(255,255,255,.5),0 4px 13px rgba(0,0,0,.3);filter:saturate(1.08) brightness(1.12)}
.csl-tl-seg.tone-compute{background:rgba(37,126,158,.52);border-color:rgba(92,196,222,.55);color:#e8faff}
.csl-tl-seg.tone-io{background:rgba(190,118,50,.46);border-color:rgba(242,174,97,.52);color:#fff0da}
.csl-tl-seg.tone-wait{background:rgba(188,69,91,.45);border-color:rgba(255,129,146,.53);color:#ffe3e6}
.csl-tl-seg.tone-system{background:rgba(122,91,190,.5);border-color:rgba(177,142,232,.54);color:#f4edff}
.csl-tl-seg.tone-done{background:rgba(43,144,108,.5);border-color:rgba(99,208,165,.5);color:#e1fbf1}
.csl-tl-seg.tone-idle{background:rgba(255,255,255,.035);border:1px dashed rgba(255,255,255,.19);color:#b6c2ca;font-weight:500}
.csl-tl-seg.is-active.tone-idle{border-color:rgba(255,255,255,.36);color:#e2eaef}
.csl-tl-cursor{position:absolute;top:-2px;bottom:-2px;left:0;width:2px;margin-left:-1px;border-radius:1px;background:#f7fcfd;box-shadow:0 0 0 2px rgba(255,255,255,.15),0 0 9px rgba(255,255,255,.48);pointer-events:none;z-index:3}
.csl-tl-marker{position:absolute;top:0;bottom:0;left:0;border-left:1px dashed rgba(255,142,157,.9);pointer-events:none;z-index:4}
.csl-tl-axis{position:relative;height:17px;margin:5px 11px 0 73px}
.csl-tl-axis span{position:absolute;top:0;color:#b8c9d3;font:11.5px/1.5 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums;white-space:nowrap;transform:translateX(-50%)}
.csl-tl-axis span:first-child{transform:none}
.csl-tl-axis span:last-child{transform:translateX(-100%)}
.csl-tl-scrub{margin:8px 1px 0}
.csl-tl-scrub-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 1px;color:#d0dce3;font-size:12px}
.csl-tl-scrub-head span:last-child{color:#a6b8c3;font-size:11px}
.csl-tl-range{appearance:auto;width:100%;height:22px;margin:0;accent-color:#57c4d3;cursor:pointer}
.csl-tl-now{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:9px}
.csl-tl-now:has(.csl-tl-status:only-child){grid-template-columns:minmax(0,1fr)}
.csl-tl-status{padding:7px 10px 7px;border:1px solid rgba(255,255,255,.06);border-radius:8px;background:rgba(0,0,0,.16)}
.csl-tl-status>b{display:block;margin-bottom:2px;color:#8fdce7;font-size:10.5px;line-height:1.55;font-weight:650;letter-spacing:.025em}
.csl-tl-status>p{margin:0;color:#c1ccd3;font-size:12px;line-height:1.62}
.csl-tl-status strong{font-weight:650}
.csl-tl-status .tone-text-compute{color:#8ddcf0}.csl-tl-status .tone-text-io{color:#f4bd7b}.csl-tl-status .tone-text-wait{color:#ff98a8}.csl-tl-status .tone-text-system{color:#cbb2fd}.csl-tl-status .tone-text-done{color:#84e4be}.csl-tl-status .tone-text-idle{color:#8d9aa4}

/* 流程：点任意一站，只显示当前这一站的解释。 */
.csl-flow-track{display:flex;align-items:stretch;gap:0;margin-top:12px;padding-bottom:2px;overflow-x:auto;scrollbar-width:thin}
.csl-flow-node{appearance:none;display:flex;align-items:center;justify-content:center;flex:1 1 0;gap:6px;min-width:86px;padding:9px 7px;border:1px solid rgba(255,255,255,.11);border-radius:10px;background:#20282d;color:#aab8c2;font-weight:600;font-size:12.5px;line-height:1.35;font-family:inherit;text-align:left;cursor:pointer;transition:border-color .16s,background .16s,color .16s,box-shadow .16s}
.csl-flow-node:hover{border-color:rgba(103,199,216,.42);color:#e4f3f7}
.csl-flow-node.is-active{border-color:#5fc6d8;background:rgba(45,138,160,.3);color:#f4fcfe;box-shadow:0 0 0 3px rgba(76,183,203,.085)}
.csl-flow-num{display:inline-grid;place-items:center;flex:0 0 auto;width:18px;height:18px;border-radius:50%;background:rgba(255,255,255,.085);color:inherit;font:600 10px/1 "Cascadia Mono",Consolas,monospace}
.csl-flow-node.is-active .csl-flow-num{background:#60c9d9;color:#0e2329}
.csl-flow-arrow{display:grid;place-items:center;flex:0 0 18px;color:#607581;font-size:15px;line-height:1;user-select:none}
.csl-flow-detail{margin-top:10px;padding:10px 13px 10px;min-height:52px;border:1px solid rgba(255,255,255,.065);border-left:2px solid #59c3d4;border-radius:0 9px 9px 0;background:rgba(255,255,255,.027)}
.csl-flow-detail-text{margin:0;color:#e3e9ed;font-size:14.5px;line-height:1.67}
.csl-flow-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:8px}
.csl-flow-count{color:#84959f;font:10.5px/1.5 "Cascadia Mono",Consolas,monospace;letter-spacing:.03em}
.csl-flow-nav{display:flex;gap:6px}
.csl-flow-btn{appearance:none;padding:4px 10px;border:1px solid rgba(255,255,255,.15);border-radius:7px;background:rgba(255,255,255,.035);color:#d9e3e8;font:inherit;font-size:12px;line-height:1.55;cursor:pointer}
.csl-flow-btn:hover:not(:disabled){border-color:rgba(97,197,214,.52);background:rgba(80,168,186,.13)}
.csl-flow-btn:disabled{opacity:.32;cursor:default}

/* 对比：真表格比用分号串起三行比较更容易扫读。 */
.csl-cmp-scroll{margin-top:11px;overflow-x:auto;border:1px solid rgba(255,255,255,.07);border-radius:10px;scrollbar-width:thin}
.csl-cmp-table{width:100%;min-width:430px;border-collapse:collapse;font-size:13px;line-height:1.6;text-align:left}
.csl-cmp-table thead th{padding:8px 10px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(46,150,172,.115);color:#95d8e5;font-size:11.5px;line-height:1.6;font-weight:650;letter-spacing:.025em;white-space:nowrap}
.csl-cmp-table td,.csl-cmp-table tbody th{padding:8px 10px;border-top:1px solid rgba(255,255,255,.065);color:#dfe5e9;font-size:13px;line-height:1.6;font-weight:400;text-align:left;vertical-align:top}
.csl-cmp-table tbody tr:first-child td,.csl-cmp-table tbody tr:first-child th{border-top:0}
.csl-cmp-table tbody th{width:23%;color:#f0f3f5;font-weight:600}
.csl-cmp-table td:nth-child(2){color:#f2f5f7}
.csl-cmp-table tbody tr:nth-child(even){background:rgba(255,255,255,.018)}
.csl-cmp-note{margin:8px 2px 0;color:#aab6be;font-size:12.3px;line-height:1.63}

/* 实验台：滑块 + 实时卷积画布 + 权重柱状图，形态对齐讲义里的降噪实验截图。 */
.csl-labv-controls{display:flex;flex-direction:column;gap:9px;margin-top:13px}
.csl-labv-control{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:1px 10px;align-items:baseline}
.csl-labv-clabel{color:#dfe4e8;font-size:13px;line-height:1.55}
.csl-labv-cvalue{color:#f2f5f6;font:650 13.5px/1.5 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums;text-align:right}
.csl-labv-slider{grid-column:1/-1;appearance:auto;width:100%;height:22px;margin:0;accent-color:#57c4d3;cursor:pointer}
.csl-labv-panels{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}
.csl-labv-panel{flex:1 1 150px;min-width:140px}
.csl-labv-canvas{display:block;width:100%;aspect-ratio:4/3;border-radius:9px;background:#101417;box-shadow:inset 0 0 0 1px rgba(255,255,255,.07)}
.csl-labv-plabel{margin-top:6px;color:#c3ccd3;font-size:12.5px;line-height:1.5;text-align:center}
.csl-labv-weights{margin-top:12px;padding:10px 12px 11px;border:1px solid rgba(255,255,255,.06);border-radius:10px;background:rgba(0,0,0,.16)}
.csl-labv-whead{display:flex;align-items:baseline;justify-content:space-between;gap:10px;color:#cfd8de;font-size:12.5px;line-height:1.55}
.csl-labv-whead span:last-child{color:#9fb0ba;font-size:11.5px}
.csl-labv-bars{display:flex;align-items:flex-end;gap:26px;height:86px;margin-top:10px;padding-left:6px}
.csl-labv-bar{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:34px}
.csl-labv-barval{margin-bottom:3px;color:#eaf1f5;font:650 11px/1.4 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums}
.csl-labv-barfill{width:26px;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#4c9fe0,#2f6fb4);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14)}
.csl-labv-barnum{margin-top:4px;color:#b9c5cd;font:600 11.5px/1.4 "Cascadia Mono",Consolas,monospace}
.csl-labv-note{margin-top:8px;color:#aab6be;font-size:12px;line-height:1.6}

/* 图示语汇：a–e 语气色，统一图注。 */
.csl-visual .tone-a{--tone:#5fc6d8}
.csl-visual .tone-b{--tone:#e0a45e}
.csl-visual .tone-c{--tone:#a78ce8}
.csl-visual .tone-d{--tone:#5fd3a5}
.csl-visual .tone-e{--tone:#ea7f95}
.csl-visual-note{margin:11px 0 0;padding-top:9px;border-top:1px dashed rgba(255,255,255,.09);color:#a9b6bf;font-size:12.5px;line-height:1.62}

/* 矩阵：观察窗 + 热力。 */
.csl-mx-panels{display:flex;flex-wrap:wrap;gap:16px;margin-top:12px}
.csl-mx-panel{flex:1 1 250px;min-width:210px}
.csl-mx-plabel{margin-bottom:6px;color:#c9d5dc;font-weight:600;font-size:12px;line-height:1.5;font-family:inherit;letter-spacing:.02em}
.csl-mx-grid{display:grid;gap:3px}
.csl-mx-cell{display:flex;align-items:center;justify-content:center;min-height:30px;padding:3px 4px;border-radius:5px;background:rgba(255,255,255,.035);color:#dde6ea;font:500 12px/1.35 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.csl-mx-cell.is-head{background:rgba(255,255,255,.075);color:#eef4f6;font-weight:650}
.csl-mx-cell.is-num{color:#eaf6f9}
.csl-mx-cell.is-window{box-shadow:inset 0 0 0 1.5px rgba(111,211,226,.9);background:rgba(95,198,216,.26)!important;color:#f2fdff;font-weight:650}
.csl-mx-windowlabel{display:flex;align-items:center;gap:6px;margin-top:7px;color:#9edcea;font-size:11.5px;line-height:1.5}
.csl-mx-windowlabel i{flex:0 0 auto;width:10px;height:10px;border-radius:3px;background:rgba(95,198,216,.28);box-shadow:inset 0 0 0 1.5px #6fd3e2}
.csl-mx-note{margin-top:6px;color:#aab7c0;font-size:12px;line-height:1.62}
.csl-mx-output{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 10px;margin-top:14px;padding:9px 12px;border-radius:9px;border:1px solid rgba(95,198,216,.22);background:rgba(95,198,216,.07)}
.csl-mx-output-label{color:#b9c8d0;font-size:12px}
.csl-mx-output-value{color:#8ee6f4;font:650 16px/1.4 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums}
.csl-mx-output-note{color:#a3b2bb;font-size:12px}

/* 函数图：网格、轴线、游标读数。 */
.csl-plot{margin-top:10px}
.csl-plot-svg{display:block;width:100%;height:auto;touch-action:none;cursor:crosshair}
.csl-plot-bg{fill:rgba(255,255,255,.022)}
.csl-plot-grid{stroke:rgba(255,255,255,.075);stroke-width:1}
.csl-plot-axis{stroke:rgba(255,255,255,.26);stroke-width:1.2}
.csl-plot-tick{fill:#93a3ad;font:11px "Cascadia Mono",Consolas,monospace}
.csl-plot-axislabel{fill:#aab8c1;font-weight:600;font-size:11.5px;font-family:inherit;letter-spacing:.04em}
.csl-plot-line{fill:none;stroke:var(--tone);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.csl-plot-line.is-dashed{stroke-dasharray:5 5;stroke-width:1.8}
.csl-plot-dot{fill:#1b2126;stroke:#f4fbfd;stroke-width:2}
.csl-plot-marklabel{fill:#d8e6ec;font-weight:600;font-size:11px;font-family:inherit}
.csl-plot-cursor line{stroke:rgba(255,255,255,.4);stroke-width:1;stroke-dasharray:3 4}
.csl-plot-cursor-dot{fill:var(--tone);stroke:#0f1417;stroke-width:1.5}
.csl-plot-legend{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:9px;color:#c3cfd7;font-size:11.5px}
.csl-plot-legend-item{display:inline-flex;align-items:center;gap:6px}
.csl-plot-legend-item i{display:inline-block;width:14px;height:0;border-top:2.4px solid var(--tone);border-radius:2px}
.csl-plot-legend-item i.is-dashed{border-top-style:dashed;border-top-width:2px}
.csl-plot-readout{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 14px;margin-top:9px;padding:7px 10px;border-radius:8px;background:rgba(255,255,255,.04);font-variant-numeric:tabular-nums}
.csl-plot-readout-x{color:#e6eef2;font:600 12px/1.5 "Cascadia Mono",Consolas,monospace}
.csl-plot-readout.is-idle .csl-plot-readout-x{color:#93a2ab;font-weight:500;font-size:12px;line-height:1.5;font-family:inherit}
.csl-plot-readout-item{display:inline-flex;align-items:center;gap:5px;color:#c6d2da;font:500 12px/1.5 "Cascadia Mono",Consolas,monospace}
.csl-plot-readout-item i{width:8px;height:8px;border-radius:2px;background:var(--tone)}

/* 地址空间：按区段比例铺开。 */
.csl-mem{margin-top:11px}
.csl-mem-hint{display:flex;justify-content:space-between;margin-bottom:5px;color:#8496a1;font:11px/1.5 "Cascadia Mono",Consolas,monospace}
.csl-mem-map{display:flex;flex-direction:column;gap:4px;min-height:270px}
.csl-mem-row{display:grid;grid-template-columns:58px minmax(0,1fr) 58px;gap:6px;min-height:36px;flex-basis:0}
.csl-mem-addr{padding-top:4px;color:#7f929d;font:11px/1.4 "Cascadia Mono",Consolas,monospace;font-variant-numeric:tabular-nums}
.csl-mem-addr.is-end{text-align:right;color:#6d7f8a}
.csl-mem-block{display:flex;flex-direction:column;justify-content:center;gap:1px;padding:6px 12px;border-radius:7px;overflow:hidden;border:1px solid rgba(95,198,216,.34);background:rgba(95,198,216,.13);color:#eaf9fc}
.csl-mem-block.tone-b{border-color:rgba(224,164,94,.36);background:rgba(224,164,94,.13);color:#fff3e2}
.csl-mem-block.tone-c{border-color:rgba(167,140,232,.36);background:rgba(167,140,232,.13);color:#f2ecff}
.csl-mem-block.tone-d{border-color:rgba(95,211,165,.34);background:rgba(95,211,165,.12);color:#e6fff5}
.csl-mem-block.tone-e{border-color:rgba(234,127,149,.34);background:rgba(234,127,149,.12);color:#ffeaee}
.csl-mem-label{font-weight:600;font-size:12.5px;line-height:1.4;font-family:inherit;letter-spacing:.005em}
.csl-mem-note{color:rgba(255,255,255,.62);font-size:11px;line-height:1.4;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csl-mem-foot{margin-top:9px;color:#aab7c0;font-size:12px;line-height:1.62}

/* 层级树：横向可滚，路径高亮。 */
.csl-tree-scroll{overflow-x:auto;margin-top:8px;padding-bottom:4px}
.csl-tree-svg{display:block;width:100%}
.csl-tree-edge{fill:none;stroke:rgba(255,255,255,.18);stroke-width:1.3}
.csl-tree-edge.is-path{stroke:rgba(95,198,216,.85);stroke-width:2}
.csl-tree-box{fill:rgba(255,255,255,.045);stroke:rgba(255,255,255,.17);stroke-width:1}
.csl-tree-node.is-path .csl-tree-box{stroke:rgba(111,211,226,.85);fill:rgba(95,198,216,.13)}
.csl-tree-label{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;padding:4px 6px;text-align:center;overflow:hidden}
.csl-tree-name{color:#e9f2f5;font-weight:600;font-size:12px;line-height:1.3;font-family:inherit;letter-spacing:.005em}
.csl-tree-label small{margin-top:2px;max-width:100%;color:#93a4ae;font-size:10.5px;line-height:1.3;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

/* 时序图：点消息看细节。 */
.csl-sq{margin-top:10px}
.csl-sq-head{display:flex;margin-bottom:2px}
.csl-sq-actor{display:flex;flex:1 1 0;flex-direction:column;align-items:center;gap:1px;min-width:0;padding:0 4px;text-align:center}
.csl-sq-actor b{max-width:100%;color:#eaf4f8;font-weight:600;font-size:12.5px;line-height:1.4;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csl-sq-actor span{max-width:100%;color:#8496a1;font-size:10.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csl-sq-body{position:relative;margin-top:6px;border-top:1px solid rgba(255,255,255,.08);border-bottom:1px solid rgba(255,255,255,.08)}
.csl-sq-life{position:absolute;top:0;bottom:0;width:1px;background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.16),rgba(255,255,255,.03));transform:translateX(-50%)}
.csl-sq-msg{position:relative;display:block;width:100%;height:56px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.csl-sq-line{position:absolute;top:29px;height:0;border-top:2px solid var(--tone);opacity:.85}
.csl-sq-line:after{content:"";position:absolute;top:-4.6px;right:-1px;border:4.6px solid transparent;border-left:7px solid var(--tone)}
.csl-sq-line.is-reverse:after{right:auto;left:-1px;border-left:0;border-right:7px solid var(--tone)}
.csl-sq-line.is-dashed{border-top-style:dashed}
.csl-sq-line.is-self{border-top-style:dotted;opacity:.6}
.csl-sq-line.is-self:after{display:none}
.csl-sq-label{position:absolute;top:8px;max-width:46%;transform:translateX(-50%);padding:1px 6px;border-radius:5px;background:#1b2126;color:#dfe9ee;font-weight:500;font-size:11.5px;line-height:1.55;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.csl-sq-msg:hover .csl-sq-label{color:#f2fdff;background:#233038}
.csl-sq-msg.is-active .csl-sq-label{color:#f2fdff;background:#22323a;box-shadow:0 0 0 1px rgba(111,211,226,.4)}
.csl-sq-msg.is-active .csl-sq-line{opacity:1;border-top-width:2.5px}
.csl-sq-detail{margin-top:10px;padding:8px 11px;border-radius:8px;border-left:2px solid var(--csl-a);background:rgba(255,255,255,.04)}
.csl-sq-detail-step{display:inline-block;margin-right:8px;color:#8cdeea;font-weight:650;font-size:10.5px;line-height:1.6;font-family:inherit;letter-spacing:.06em}
.csl-sq-detail b{color:#eef7fa;font-weight:600;font-size:12px;line-height:1.5;font-family:inherit}
.csl-sq-detail p{margin:3px 0 0;color:#c7d3da;font-size:12.5px;line-height:1.62}
.csl-sq-hint{margin-top:8px;color:#7f919c;font-size:11px;line-height:1.5;text-align:right}

/* 代码：步骤高亮 + 行注。 */
.csl-code-steps{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 8px}
.csl-code-step{padding:3px 9px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.03);color:#c3d0d8;font-weight:600;font-size:11px;line-height:1.6;font-family:inherit;cursor:pointer}
.csl-code-step:hover{background:rgba(95,198,216,.12);border-color:rgba(95,198,216,.4)}
.csl-code-step.is-active{background:rgba(95,198,216,.18);border-color:rgba(111,211,226,.65);color:#eafcff}
.csl-code{margin-top:8px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:#12171a;overflow:auto;max-height:430px}
.csl-code-line{display:grid;grid-template-columns:38px minmax(0,1fr);align-items:start;min-height:21px}
.csl-code-line.has-note{grid-template-columns:38px minmax(0,1fr) minmax(90px,32%)}
.csl-code-no{position:sticky;left:0;padding:2px 8px 2px 0;background:#12171a;color:#5f717c;font:11px/1.65 "Cascadia Mono",Consolas,monospace;text-align:right;user-select:none}
.csl-code-line code{display:block;padding:2px 12px;color:#dce6ea;font:12px/1.65 "Cascadia Mono","SFMono-Regular",Consolas,monospace;white-space:pre;tab-size:2}
.csl-code-line.is-hot{background:rgba(95,198,216,.13);box-shadow:inset 2px 0 0 #6fd3e2}
.csl-code-note{padding:3px 8px;border-left:1px solid rgba(255,255,255,.07);color:#93a5af;font-size:11px;line-height:1.5;font-family:inherit}
.csl-code-note.tone-b{color:#e6bf8d}.csl-code-note.tone-c{color:#c3b0ee}.csl-code-note.tone-d{color:#8fe0bd}.csl-code-note.tone-e{color:#f0a9b6}
.csl-code-explain{margin-top:9px;padding:8px 11px;border-radius:8px;border:1px solid rgba(95,198,216,.2);background:rgba(95,198,216,.08)}
.csl-code-explain b{color:#8cdeea;font:650 11px/1.5 "Cascadia Mono",Consolas,monospace}
.csl-code-explain p{margin:3px 0 0;color:#d3e0e6;font-size:12.5px;line-height:1.65}

/* 原图与前后对比。 */
.csl-img-frame{position:relative;margin-top:10px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:#12171a;overflow:hidden}
.csl-img-frame img,.csl-img-compare-frame img{display:block;width:100%;height:auto}
.csl-img-missing{padding:26px 14px;background:rgba(255,255,255,.03);color:#93a5af;font-size:12px;text-align:center}
.csl-img-hotspot{position:absolute;width:22px;height:22px;padding:0;transform:translate(-50%,-50%);border:1.5px solid rgba(255,255,255,.85);border-radius:50%;background:rgba(15,20,23,.7);color:#f4fbfd;font:650 11px/1 "Cascadia Mono",Consolas,monospace;cursor:pointer;backdrop-filter:blur(2px)}
.csl-img-hotspot.is-active{background:#5fc6d8;border-color:#f4fbfd;color:#082a30;box-shadow:0 0 0 4px rgba(95,198,216,.25)}
.csl-img-spotnote{margin-top:8px;padding:8px 11px;border-radius:8px;border-left:2px solid var(--csl-a);background:rgba(255,255,255,.04)}
.csl-img-spotnote b{color:#e8f4f8;font-weight:600;font-size:12px;line-height:1.5;font-family:inherit}
.csl-img-spotnote p{margin:2px 0 0;color:#c8d4db;font-size:12.5px;line-height:1.62}
.csl-img-spothint{margin-top:6px;color:#83959f;font-size:11px;line-height:1.5}
.csl-img-caption{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 10px;margin-top:8px;color:#aebbc3;font-size:12px;line-height:1.6}
.csl-img-caption small{color:#7f919c;font-size:10.5px}
.csl-img-compare{margin-top:10px}
.csl-img-compare-frame{position:relative;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:#12171a;overflow:hidden}
.csl-img-compare-frame .is-before{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.csl-img-divider{position:absolute;top:0;bottom:0;width:2px;background:rgba(255,255,255,.9);transform:translateX(-1px);pointer-events:none;box-shadow:0 0 8px rgba(0,0,0,.5)}
    .csl-img-corner{position:absolute;bottom:8px;padding:1px 7px;border-radius:5px;background:rgba(10,14,16,.62);color:#e9f2f5;font-weight:600;font-size:10.5px;line-height:1.6;font-family:inherit;letter-spacing:.04em}
.csl-img-corner.is-left{left:8px}
.csl-img-corner.is-right{right:8px}
.csl-img-split{display:block;width:100%;margin-top:8px;accent-color:#5fc6d8}

/* 声明式手绘图。 */
.csl-cu-frame{margin-top:10px;padding:6px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:rgba(255,255,255,.022);overflow:hidden}
.csl-cu-svg{display:block;width:100%;height:auto}
.csl-cu-box{fill:rgba(255,255,255,.04);stroke:var(--tone);stroke-width:1.2}
.csl-cu-line{fill:none;stroke:var(--tone);stroke-width:1.6}
.csl-cu-line.is-dashed{stroke-dasharray:5 4}
.csl-cu-text{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;height:100%;padding:4px;text-align:center;overflow:hidden}
.csl-cu-text span{color:#eaf3f6;font-weight:600;font-size:12px;line-height:1.3;font-family:inherit}
.csl-cu-text small{margin-top:1px;color:var(--tone);font-size:10.5px;line-height:1.3;font-family:inherit}
.csl-cu-label{fill:#dbe7ec;font-weight:600}
.csl-cu-label.tone-a{fill:#8cdcea}.csl-cu-label.tone-b{fill:#f0c490}.csl-cu-label.tone-c{fill:#c9b6f2}.csl-cu-label.tone-d{fill:#9be8c8}.csl-cu-label.tone-e{fill:#f4b3bf}
.csl-cu-arrowlabel{fill:#c9d7de;font-weight:600;font-size:11px;font-family:inherit}

/* 自定义 HTML：沙箱。 */
.csl-html-frame{display:block;width:100%;margin-top:10px;border:1px solid rgba(255,255,255,.08);border-radius:10px;background:#12171a}
.csl-html-hint{margin-top:6px;color:#7f919c;font-size:11px}

@media (max-width:680px){
  .csl-paper{padding:22px 18px 34px}
  .csl-title{font-size:25px}
  .csl-point-title{font-size:18.5px}
  .csl-visual{padding:13px 12px 13px;border-radius:13px}
  .csl-tl-row{grid-template-columns:45px minmax(0,1fr);gap:7px}
  .csl-tl-axis{margin-left:63px}
  .csl-tl-marker-rail{margin-left:52px}
  .csl-tl-marker-rail.is-shared{margin-left:63px}
  .csl-tl-marker-label{font-size:10.5px;padding:0 5px}
  .csl-tl-seg{font-size:10px;padding:0 2px}
  .csl-tl-rowlabel{font-size:11.5px}
  .csl-tl-now{grid-template-columns:minmax(0,1fr)}
  .csl-tl-scrub-head span:last-child{display:none}
  .csl-flow-node{min-width:80px;font-size:11.5px;padding:8px 5px}
  .csl-flow-arrow{flex-basis:14px}
  .csl-flow-track{margin-left:-1px;margin-right:-1px}
  .csl-cmp-table{font-size:12.5px}
  .csl-cmp-table thead th,.csl-cmp-table td,.csl-cmp-table tbody th{padding:7px 8px}
  .csl-labv-panel{flex:1 1 120px;min-width:118px}
  .csl-labv-bars{gap:18px}
  .csl-mx-panel{flex-basis:100%;min-width:0}
  .csl-mx-cell{min-height:27px;font-size:11.5px}
  .csl-mem-row{grid-template-columns:44px minmax(0,1fr) 44px}
  .csl-mem-addr{font-size:10px}
  .csl-code-line.has-note{grid-template-columns:34px minmax(0,1fr)}
  .csl-code-note{display:none}
  .csl-sq-actor b{font-size:11.5px}
  .csl-sq-actor span{display:none}
  .csl-sq-label{max-width:52%;font-size:10.5px}
  .csl-sq-hint{text-align:left}
  .csl-plot-readout-x{font-size:11px}
  .csl-tree-label small{font-size:12px}
}

  /* ---- lanes：共享区 + 每单元私有块 ---- */
  .csl-lanes-frame{border:1px solid var(--csl-line);border-radius:14px;padding:14px;background:rgba(255,255,255,.014)}
  .csl-lanes-shared{display:flex;flex-direction:column;align-items:center;gap:3px;padding:13px 16px;margin-bottom:11px;border-radius:10px;border:1px solid rgba(120,186,214,.36);background:linear-gradient(180deg,rgba(88,150,180,.22),rgba(88,150,180,.07));text-align:center}
  .csl-lanes-shared strong{font-size:13px;line-height:1.6;font-weight:650;letter-spacing:.02em;color:#d3ecf7}
  .csl-lanes-shared-items{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 16px;font-size:13.5px;line-height:1.8;color:#c8d6df}
  .csl-lanes-grid{display:grid;grid-template-columns:repeat(var(--csl-lanes,3),minmax(0,1fr));gap:10px}
  .csl-lane{display:flex;flex-direction:column;gap:7px;padding:10px;border:1px solid var(--csl-line);border-radius:11px;background:rgba(255,255,255,.012)}
  .csl-lane-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
  .csl-lane-head strong{font-size:14px;font-weight:650;line-height:1.5;color:var(--csl-strong)}
  .csl-lane-meta{font-size:11.5px;color:var(--csl-muted);font-variant-numeric:tabular-nums;white-space:nowrap}
  .csl-lane-cells{display:flex;flex-direction:column;gap:6px}
  .csl-lane-cell{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border-radius:8px;border:1px solid rgba(255,255,255,.075);background:rgba(255,255,255,.045)}
  .csl-lane-cell-label{font-size:13.5px;line-height:1.55;color:var(--csl-strong)}
  .csl-lane-cell-sub{font-size:12px;line-height:1.6;color:var(--csl-muted);font-variant-numeric:tabular-nums}
  .csl-lane-cell.tone-compute{background:rgba(37,126,158,.3);border-color:rgba(92,196,222,.38)}
  .csl-lane-cell.tone-io{background:rgba(190,118,50,.26);border-color:rgba(242,174,97,.36)}
  .csl-lane-cell.tone-wait{background:rgba(188,69,91,.26);border-color:rgba(255,129,146,.34)}
  .csl-lane-cell.tone-system{background:rgba(122,91,190,.28);border-color:rgba(177,142,232,.38)}
  .csl-lane-cell.tone-done{background:rgba(43,144,108,.26);border-color:rgba(99,208,165,.36)}
  .csl-lane-cell.tone-idle{background:rgba(255,255,255,.022);border-style:dashed}
  .csl-lane-foot{margin-top:auto;padding-top:6px;border-top:1px dashed rgba(255,255,255,.14);font-size:11.5px;line-height:1.7;color:var(--csl-muted)}
  @media (max-width:640px){.csl-lanes-grid{grid-template-columns:1fr}.csl-lane-foot{margin-top:0}}
`;
  const CSS_FINAL = CSS + CSS_VISUAL + `
.csl-zoom-frame{position:relative;margin:16px 0 0;min-width:0}
.csl-zoom-frame>.csl-visual{margin:0}
.csl-zoom-frame .csl-visual-badge{max-width:calc(100% - 68px)}
.csl-zoom-frame:popover-open,.csl-zoom-frame:fullscreen{box-sizing:border-box;margin:auto;inset:0;width:min(1140px,96vw);max-width:98vw;max-height:94vh;overflow:auto;padding:0;background:#192127;color:#eaf5fa;border:1px solid #47636e;border-radius:16px;container-type:inline-size;overscroll-behavior:contain}
.csl-zoom-frame:popover-open::backdrop{background:#070e17de}
.csl-root .csl-zoom-button{display:block;position:absolute;z-index:6;top:10px;right:10px;border:1px solid #47616d;border-radius:8px;background:#19252e;color:#c6e4ed;cursor:pointer;font-family:inherit;font-size:13px;padding:5px 10px}
.csl-interactive{--glow:#85dfed;font-size:14px;line-height:1.65}
.csl-interactive :is(button,select,input:not([type=range],[type=checkbox])){font:inherit;font-size:14px;padding:6px 11px;min-width:0;max-width:100%;border-radius:8px;color:#e9f4f9;background:#26353f;border:1px solid #485965}
.csl-interactive :is(button,select){cursor:pointer}
.csl-interactive button:disabled{cursor:default;opacity:.5}
.csl-interactive button:hover:not(:disabled){border-color:var(--glow);background:#235164}
.csl-interactive input[type=number]{width:72px}
.csl-interactive :is(select, input){accent-color:var(--glow)}
.csl-interactive p{margin:6px 0 10px;color:#d3e0e7}
.csl-exp-line,.csl-exp-actions,.csl-exp-control span{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0}
.csl-exp-line,.csl-exp-control span{justify-content:space-between}
.csl-exp-line>input{flex:1}
.csl-exp-control{display:block;margin:14px 0}
.csl-exp-control span{margin:0}
.csl-exp-control b,.csl-player strong{color:var(--glow);font-variant-numeric:tabular-nums}
.csl-exp-control input{width:100%;margin:6px 0}
.csl-player progress{display:block;width:100%;height:5px;accent-color:var(--glow)}
.csl-exp-outputs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:10px;margin:14px 0}
.csl-exp-answer,.csl-exp-outputs>div{padding:14px;margin-top:12px;border:1px solid #374854;background:#121d24;border-radius:10px}
.csl-exp-outputs b{display:block;font-size:22px;color:var(--glow);font-variant-numeric:tabular-nums}
.csl-exp-outputs code{color:#c1d4df;background:none;padding:0}
.csl-exp-outputs mark{color:#18202b;background:#91e9ec}
.csl-cells{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}
.csl-cells>span,.csl-state-line{padding:6px 10px;border-radius:7px;border:1px solid #445361;background:#25333d;color:#cadce6;min-width:36px;text-align:center}
.csl-state-line{display:flex;gap:6px;align-items:center;justify-content:space-between;margin:7px 0}
.csl-interactive .is-current{background:#174256;border-color:#75dbe6;color:#ecfeff;box-shadow:inset 0 -2px #75dbe6}
.csl-gantt small{display:block;font-size:11px;font-variant-numeric:tabular-nums}
.csl-points>.csl-point:first-child:has(>.csl-point-copy:first-child){margin-top:0;padding-top:0;border-top:0}
.csl-point-title-block{display:block;min-width:0}
.csl-point-sub{margin:6px 0 0;color:#93bcd6;font-size:13.5px;line-height:1.62;font-weight:500;letter-spacing:.01em}
.csl-hl{background:rgba(226,178,80,.16);border-bottom:1px solid rgba(226,178,80,.45);border-radius:3px;padding:0 .14em;color:#f1d8a1;-webkit-text-fill-color:#f1d8a1}
.csl-gantt{display:grid;grid-auto-columns:minmax(54px,1fr);overflow:auto;padding:4px 0 10px;margin-bottom:7px;gap:1px}
.csl-gantt span{grid-row:1;text-align:center;padding:6px 0;overflow:hidden;background:hsl(calc(194 + var(--id)*65) 38% 32%);border-radius:4px;color:#fff}

.csl-root{container-type:inline-size;overflow-wrap:anywhere}
.csl-root :is(summary,button,input):focus-visible{outline:2px solid #a4e6ff;outline-offset:2px}
.csl-root .csl-visual{background:linear-gradient(150deg,#20292f,#191e23 75%);box-shadow:none;border-color:#374249}
.csl-root .csl-visual-lead,.csl-root .csl-visual-note{font-size:14px;line-height:1.65;color:#c9d4db}
.csl-more{margin:14px 0;border-block:1px solid #353c40}
.csl-more summary{cursor:pointer;padding:11px 2px;color:#aee3ed;font-size:14px;font-weight:600}
.csl-more summary span{float:right;color:#bcc9d2;font-size:13px;font-weight:400}
.csl-more .csl-steps{margin:2px 0 15px}
.csl-tl-nav{display:flex;justify-content:center;gap:8px;margin-top:7px}
.csl-root .csl-flow-btn{min-height:34px;font-size:13px}
.csl-tl-track-head{flex-wrap:wrap;gap:2px 10px}
.csl-tl-total{flex:0 1 auto;color:#d3dee5;font-size:13px}
.csl-tl-total.is-late{color:#ffacb7}
.csl-tl-total.is-ontime{color:#7ee4be}
.csl-tl-marker-rail{pointer-events:auto}
.csl-tl-marker-label{cursor:pointer;max-width:100%;justify-content:center;transform:none;font-size:12px}
.csl-tl-marker-rail.is-shared,.csl-tl-axis{margin-left:74px;margin-right:12px}
.csl-root .csl-tl-row{grid-template-columns:54px minmax(0,1fr);gap:8px}
.csl-tl-marker-rail:not(.is-shared){margin-left:62px}
.csl-tl-seg{opacity:1;font-size:12.5px;padding:0}
.csl-tl-seg span{min-width:0;overflow:hidden;text-overflow:ellipsis}
.csl-tl-cursor{background:linear-gradient(#fff 20%,rgba(255,255,255,.15) 22% 78%,#fff 80%);box-shadow:none}
.csl-tl-cursor:before{content:"";position:absolute;top:-2px;left:-3px;border:4px solid transparent;border-top-color:#fff}
.csl-tl-seg[data-series="b"]{background:#574282;border-color:#bfa4fa;color:#fff}
.csl-tl-seg[data-series="c"]{background:#75482b;border-color:#eab073;color:#fff}
.csl-tl-seg.is-active{box-shadow:inset 0 0 0 1px #f7ffff;filter:brightness(1.2)}
.csl-tl-status>b,.csl-tl-legend,.csl-tl-axis span{font-size:12px}
.csl-tl-status>p,.csl-tl-track-name,.csl-plot-readout-item,.csl-plot-readout-x{font-size:13px}
.csl-tl-rowlabel{white-space:normal}
.csl-plot-slider{width:100%;margin:9px 0 0;accent-color:#78d5df;cursor:pointer}
.csl-plot-svg{touch-action:pan-y}
.csl-plot-tick,.csl-plot-axislabel,.csl-plot-marklabel{font-size:12px;fill:#cad5df}
.csl-plot-legend{font-size:13px}
.csl-flow-node{font-size:13.5px}
.csl-cmp-table tbody th,.csl-cmp-table thead th:first-child{position:sticky;left:0;background:#242e35;box-shadow:1px 0 #414a50}
.csl-cmp-table td,.csl-cmp-table tbody th{font-size:14px}
@container (max-width:600px){
 .csl-paper{padding:18px 12px 26px}
 .csl-title{font-size:23px}
 .csl-visual{padding:12px}
 .csl-tl-track{padding-inline:7px}
 .csl-root .csl-tl-row{grid-template-columns:44px minmax(0,1fr);gap:6px}
 .csl-tl-marker-rail:not(.is-shared){margin-left:50px}
 .csl-tl-marker-rail.is-shared,.csl-tl-axis{margin-left:58px;margin-right:8px}
 .csl-tl-scrub-head span:last-child{display:none}
 .csl-tl-seg{font-size:11.5px}
 .csl-tl-now,.csl-lanes-grid{grid-template-columns:minmax(0,1fr)}
 .csl-tl-status{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 9px}
 .csl-tl-status>b{margin:0}
 .csl-tl-status p{margin:0}
 .csl-cmp-table{min-width:350px}
}
@media (prefers-reduced-motion:reduce){.csl-root *{transition:none!important}}

/* v3.24：时间轴连续拖动、统一标记虚线覆盖层与现代视觉优化 */
.csl-visual-timeline{background:linear-gradient(180deg,#1e252b 0%,#181e23 100%);border-color:rgba(255,255,255,.11);box-shadow:0 12px 30px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.045)}
.csl-tl-track{padding:11px 13px 12px;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(255,255,255,.028);box-shadow:inset 0 1px 0 rgba(255,255,255,.025)}
.csl-tl-rows-wrap{position:relative;margin-top:6px}
.csl-tl-rows-wrap .csl-tl-row:first-child{margin-top:0}
.csl-tl-overlay{position:absolute;top:-3px;bottom:-3px;left:62px;right:0;pointer-events:none;z-index:5}
.csl-tl-marker-line{position:absolute;top:0;bottom:0;width:0;border-left:1.75px dashed rgba(255,116,138,.86);transform:translateX(-0.875px);pointer-events:none;z-index:1}
.csl-tl-cursor-line{position:absolute;top:-4px;bottom:-4px;width:2px;margin-left:-1px;border-radius:1px;background:linear-gradient(180deg,#ffffff 0%,rgba(240,250,255,.92) 100%);box-shadow:0 0 0 1.5px rgba(15,23,28,.55),0 0 10px rgba(255,255,255,.45);pointer-events:none;z-index:3;will-change:left}
.csl-tl-cursor-line:before{content:"";position:absolute;top:-5px;left:-4px;width:10px;height:6px;clip-path:polygon(0 0,100% 0,50% 100%);background:#ffffff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}
.csl-tl-cursor-line:after{content:"";position:absolute;bottom:-3px;left:-3px;width:8px;height:8px;border-radius:50%;background:#ffffff;box-shadow:0 0 0 2px rgba(18,24,29,.7)}
.csl-tl-lane{height:34px;border-radius:7px;background:rgba(255,255,255,.046);box-shadow:inset 0 0 0 1px rgba(255,255,255,.035)}
.csl-tl-seg{height:34px;padding:0 5px;border-radius:6px;font-size:12px;font-weight:600;transition:filter .12s ease,box-shadow .12s ease,transform .12s ease}
.csl-tl-seg.is-active{box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.78),0 4px 14px rgba(0,0,0,.32);filter:brightness(1.18) saturate(1.1)}
.csl-tl-seg.is-narrow{font-size:11px;padding:0 2px}
.csl-tl-marker-label{height:22px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,124,146,.46);background:rgba(128,36,54,.52);color:#ffe0e5;font-size:11.5px;transition:background .14s,border-color .14s,transform .14s}
.csl-tl-marker-label:hover{background:rgba(164,46,68,.72);border-color:rgba(255,155,172,.75);transform:translateY(-1px)}
.csl-tl-range{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent;cursor:pointer;margin:2px 0}
.csl-tl-range::-webkit-slider-runnable-track{height:6px;border-radius:999px;background:linear-gradient(90deg,#54c7d8 var(--csl-pct,0%),rgba(255,255,255,.14) var(--csl-pct,0%))}
.csl-tl-range::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:50%;background:#ffffff;border:2.5px solid #4ec6d8;box-shadow:0 2px 8px rgba(0,0,0,.45);transition:transform .12s ease,box-shadow .12s ease}
.csl-tl-range:hover::-webkit-slider-thumb,.csl-tl-range:focus-visible::-webkit-slider-thumb{transform:scale(1.12);box-shadow:0 0 0 4px rgba(84,199,216,.24),0 2px 8px rgba(0,0,0,.45)}
.csl-tl-nav{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:8px;flex-wrap:wrap}
.csl-tl-clock b{color:#f7fcfd;font-variant-numeric:tabular-nums}
@container (max-width:600px){
 .csl-tl-overlay{left:50px}
}

/* v3.24：先思考、再展开的完整例题卡 */
.csl-challenge{margin:18px 0 0;padding:16px 18px 16px;border:1px solid rgba(114,199,216,.22);border-radius:14px;background:linear-gradient(180deg,rgba(47,128,150,.095) 0%,rgba(28,36,41,.68) 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
.csl-ch-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 8px}
.csl-ch-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;background:rgba(82,193,214,.16);border:1px solid rgba(82,193,214,.32);color:#8ce0ee;font-size:11px;font-weight:650;letter-spacing:.05em}
.csl-ch-title{margin:0;color:#f3f7f9;font-size:16.5px;font-weight:650;line-height:1.45}
.csl-ch-context{margin:0 0 10px;color:#dfe7ec;font-size:14.8px;line-height:1.72;white-space:pre-wrap}
.csl-ch-givens-list{margin:0 0 10px;padding:10px 14px 10px 28px;border-radius:10px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.075);color:#e4ecf0;font-size:14.2px;line-height:1.68}
.csl-ch-givens-list li+li{margin-top:4px}
.csl-ch-table-wrap{margin:0 0 10px;overflow-x:auto;border:1px solid rgba(255,255,255,.09);border-radius:10px;background:rgba(15,20,24,.45)}
.csl-ch-table{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.58;text-align:left}
.csl-ch-table th{padding:7px 11px;background:rgba(70,165,186,.13);color:#9ce0ec;font-weight:650;border-bottom:1px solid rgba(255,255,255,.1);white-space:nowrap}
.csl-ch-table td{padding:7px 11px;color:#e8eef2;border-top:1px solid rgba(255,255,255,.065);font-variant-numeric:tabular-nums}
.csl-ch-note{margin:0 0 10px;padding:7px 11px;border-left:2px solid #efa24c;border-radius:0 8px 8px 0;background:rgba(239,162,76,.08);color:#f7dfc1;font-size:13.8px;line-height:1.65}
.csl-ch-qbox{margin:0 0 12px}
.csl-ch-qhead{margin:0 0 6px;color:#b9cdd8;font-size:13.2px;font-weight:650}
.csl-ch-questions{margin:0;padding:0 0 0 20px;color:#f1f5f8;font-size:15px;line-height:1.75}
.csl-ch-questions li+li{margin-top:4px}
.csl-ch-tiers{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.csl-ch-tier{border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(0,0,0,.18);overflow:hidden}
.csl-ch-tier>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 13px;color:#d6e7ef;font-size:13.8px;font-weight:600;cursor:pointer;user-select:none}
.csl-ch-tier>summary::-webkit-details-marker{display:none}
.csl-ch-tier>summary:hover{background:rgba(255,255,255,.04);color:#ffffff}
.csl-ch-tier-caret{display:inline-block;margin-right:7px;font-size:11px;color:var(--csl-a);transition:transform .16s ease}
.csl-ch-tier[open]>summary .csl-ch-tier-caret{transform:rotate(90deg)}
.csl-ch-tier-meta{color:#94a7b3;font-size:12px;font-weight:450}
.csl-ch-tier-body{padding:4px 14px 13px;border-top:1px solid rgba(255,255,255,.07)}
.csl-ch-hint{margin:8px 0 0;color:#dce8ee;font-size:14.4px;line-height:1.72}
.csl-ch-subhint{margin-top:8px;border:1px dashed rgba(125,204,220,.28);border-radius:8px;background:rgba(82,193,214,.05)}
.csl-ch-subhint>summary{padding:6px 10px;font-size:13px;color:#9edcea;cursor:pointer;font-weight:550}
.csl-ch-subhint>p{margin:0;padding:4px 10px 9px;color:#dce8ee;font-size:14px;line-height:1.68}
.csl-ch-answer{margin:8px 0 0;color:#eefaf5;font-size:15px;line-height:1.75;font-weight:500}
.csl-legacy-givens{margin:12px 0 8px;padding:10px 13px;border-left:2px solid var(--csl-a);border-radius:0 9px 9px 0;background:rgba(255,255,255,.035);font-size:14.6px;line-height:1.7;color:#e5ecef}
.csl-legacy-givens-tag{display:inline-block;margin-right:8px;padding:1px 7px;border-radius:6px;background:rgba(82,193,214,.16);color:#8ce0ee;font-size:11.5px;font-weight:650}

/* v3.24：一键发送答案与手写答案图片上传 */
.csl-upload-box{margin-top:20px;padding:14px 16px;border:1px dashed rgba(154,195,212,.32);border-radius:12px;background:rgba(255,255,255,.022);transition:border-color .16s,background .16s}
.csl-upload-box.is-dragover{border-color:#56c4d8;background:rgba(86,196,216,.09)}
.csl-upload-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.csl-upload-title{font-size:14px;font-weight:650;color:#e9f1f5}
.csl-upload-sub{margin:4px 0 0;font-size:12.5px;color:#9eb0bc;line-height:1.6}
.csl-upload-btn{appearance:none;display:inline-flex;align-items:center;gap:6px;padding:6px 13px;border:1px solid rgba(125,204,220,.4);border-radius:999px;background:rgba(50,168,204,.14);color:#dff6fb;font:inherit;font-size:13px;font-weight:550;cursor:pointer;transition:background .15s,border-color .15s}
.csl-upload-btn:hover{background:rgba(50,168,204,.24);border-color:rgba(125,204,220,.7)}
.csl-upload-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:10px;margin-top:12px}
.csl-upload-card{display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(16,21,25,.72)}
.csl-upload-thumb-wrap{position:relative;aspect-ratio:4/3;border-radius:7px;overflow:hidden;background:#0d1114;cursor:zoom-in}
.csl-upload-thumb{display:block;width:100%;height:100%;object-fit:cover}
.csl-upload-del{position:absolute;top:5px;right:5px;appearance:none;width:24px;height:24px;border:1px solid rgba(255,255,255,.25);border-radius:50%;background:rgba(18,22,26,.82);color:#f4d6d9;font-size:14px;line-height:1;cursor:pointer;display:grid;place-items:center}
.csl-upload-del:hover{background:#c24354;color:#fff;border-color:#ff9ba8}
.csl-upload-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:11.5px;color:#aab8c2}
.csl-upload-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1}
.csl-upload-select{width:100%;padding:4px 7px;border:1px solid rgba(255,255,255,.16);border-radius:6px;background:rgba(255,255,255,.05);color:#e8eff3;font:inherit;font-size:12px}
.csl-upload-note{width:100%;margin-top:10px;padding:8px 11px;border:1px solid rgba(255,255,255,.15);border-radius:8px;background:rgba(255,255,255,.03);color:#eef3f6;font:inherit;font-size:13.5px;line-height:1.55;resize:vertical;min-height:42px;outline:none}
.csl-upload-note:focus{border-color:var(--csl-a)}
.csl-upload-note::placeholder{color:#84939e}
.csl-upload-err{margin:8px 0 0;color:#ff9ca8;font-size:12.5px}
.csl-lightbox{position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:rgba(8,11,14,.84);backdrop-filter:blur(6px)}
.csl-lightbox-inner{position:relative;max-width:min(92vw,960px);max-height:90vh;display:flex;flex-direction:column;gap:8px;align-items:center}
.csl-lightbox-img{max-width:100%;max-height:80vh;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.6);background:#000}
.csl-lightbox-bar{display:flex;align-items:center;gap:12px;color:#e5edf2;font-size:13px}
.csl-lightbox-close{appearance:none;padding:5px 14px;border:1px solid rgba(255,255,255,.25);border-radius:999px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:13px;cursor:pointer}
.csl-quiz-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.csl-submit.is-sent{background:#216c53;border-color:#44b98d}
.csl-submit.is-error{background:#8c3342;border-color:#e06e80}
.csl-copy-alt{appearance:none;padding:7px 13px;border:1px solid rgba(255,255,255,.2);border-radius:999px;background:transparent;color:#c9d6de;font:inherit;font-size:12.5px;cursor:pointer}
.csl-copy-alt:hover{border-color:rgba(255,255,255,.4);color:#fff}
.csl-send-msg{display:block;margin-top:4px;font-size:12.5px;line-height:1.55}
.csl-send-msg.is-ok{color:#66d9aa}
.csl-send-msg.is-warn{color:#f5c27a}
.csl-send-msg.is-err{color:#ff9ba8}

/* v3.25：无限制填空/文本输入、可视化批改打分、错题原题与图解讲评、进度仪表盘、继续学习按钮与更新提醒 */
.csl-text-input{appearance:none;width:100%;max-width:none;margin:0;padding:10px 14px;border:1px solid rgba(186,201,211,.28);border-radius:10px;background:rgba(255,255,255,.028);color:#f1ece2;font:inherit;font-size:15.5px;line-height:1.7;outline:none;resize:vertical;min-height:46px;transition:border-color .15s,background .15s}
.csl-text-input:focus{border-color:var(--csl-a);background:rgba(255,255,255,.045)}
.csl-text-input::placeholder{color:#88929b}

.csl-update-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0 0 18px;padding:10px 14px;border:1px solid rgba(82,193,214,.35);border-radius:12px;background:linear-gradient(90deg,rgba(45,146,174,.18),rgba(45,146,174,.06));color:#e4f7fb;font-size:13px;line-height:1.55}
.csl-update-bar-left{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.csl-update-dot{width:8px;height:8px;border-radius:50%;background:#4fd1b5;box-shadow:0 0 8px rgba(79,209,181,.75);flex:0 0 auto}
.csl-update-actions{display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.csl-update-link{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;background:#267992;border:1px solid #4eb7cc;color:#f3fcff;font-size:12px;font-weight:600;text-decoration:none}
.csl-update-link:hover{background:#2e8ba7}
.csl-update-ghost{appearance:none;padding:3px 9px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:transparent;color:#bcd0db;font:inherit;font-size:11.8px;cursor:pointer}
.csl-update-ghost:hover{border-color:rgba(255,255,255,.36);color:#fff}

.csl-grade-card,.csl-stats-card,.csl-progress-card{margin:18px 0 0;padding:18px 20px;border:1px solid rgba(255,255,255,.1);border-radius:16px;background:linear-gradient(180deg,#20252a 0%,#1a1e22 100%);box-shadow:0 12px 28px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.04)}
.csl-grade-top{display:flex;align-items:center;gap:22px;flex-wrap:wrap}
.csl-ring-wrap{position:relative;width:96px;height:96px;flex:0 0 auto;display:grid;place-items:center}
.csl-ring-wrap.is-sm{width:82px;height:82px}
.csl-ring-svg{width:100%;height:100%;transform:rotate(-90deg)}
.csl-ring-bg{fill:none;stroke:rgba(255,255,255,.1);stroke-width:8}
.csl-ring-fg{fill:none;stroke-width:8;stroke-linecap:round;transition:stroke-dashoffset .45s ease}
.csl-ring-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;line-height:1.2}
.csl-ring-val{font-size:19px;font-weight:750;font-variant-numeric:tabular-nums;color:#f4f8fa}
.csl-ring-wrap.is-sm .csl-ring-val{font-size:16px}
.csl-ring-sub{margin-top:2px;font-size:10.5px;color:#99a8b2}

.csl-grade-metrics{flex:1 1 240px;display:flex;flex-direction:column;gap:10px;min-width:0}
.csl-grade-score-row{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.csl-grade-badge{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;font-size:11.5px;font-weight:650;letter-spacing:.02em;border:1px solid rgba(110,195,232,.32);background:rgba(110,195,232,.12);color:#9ce0f8;margin-left:auto}
.csl-grade-badge.is-passed{border-color:rgba(70,207,149,.35);background:rgba(70,207,149,.13);color:#6de6b2}
.csl-grade-badge.is-remedial{border-color:rgba(239,162,76,.35);background:rgba(239,162,76,.12);color:#fbd296}
.csl-grade-score-label{font-size:12px;color:#98a8b3}
.csl-grade-score-num{font-size:28px;font-weight:750;color:#f5f8fa;line-height:1.15;font-variant-numeric:tabular-nums}
.csl-grade-score-max{font-size:14px;color:#98a8b3;font-variant-numeric:tabular-nums}
.csl-grade-counts{display:flex;gap:28px;flex-wrap:wrap}
.csl-grade-count{display:flex;flex-direction:column;gap:1px}
.csl-grade-count b{font-size:21px;line-height:1.25;font-weight:700;font-variant-numeric:tabular-nums}
.csl-grade-count span{font-size:12px;color:#98a8b3}
.csl-grade-count.is-ok b{color:#46cf95}
.csl-grade-count.is-err b{color:#f07488}
.csl-grade-list{margin:16px 0 0;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:6px}
.csl-grade-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:4px 2px;font-size:13.8px;line-height:1.5}
.csl-grade-row-left{display:flex;align-items:center;gap:8px;min-width:0;flex:1}
.csl-grade-mark{display:inline-grid;place-items:center;width:19px;height:19px;border-radius:50%;font-size:11px;font-weight:700;flex:0 0 auto}
.csl-grade-row.is-ok .csl-grade-mark{background:rgba(70,207,149,.16);color:#4ad499}
.csl-grade-row.is-ok .csl-grade-row-title{color:#5bd7a1}
.csl-grade-row.is-err .csl-grade-mark{background:rgba(240,116,136,.16);color:#f47d90}
.csl-grade-row.is-err .csl-grade-row-title{color:#f58b9c}
.csl-grade-row-title{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.csl-grade-status{flex:0 0 auto;font-size:12px;font-weight:600;padding:1px 8px;border-radius:999px}
.csl-grade-row.is-ok .csl-grade-status{color:#4ad499;background:rgba(70,207,149,.11)}
.csl-grade-row.is-err .csl-grade-status{color:#f47d90;background:rgba(240,116,136,.12)}
.csl-grade-summary{margin:14px 2px 0;color:#e4eaee;font-size:15px;line-height:1.75;white-space:pre-wrap}

/* 错题原题重现 + 解析 */
.csl-mistakes{margin:26px 0 0;display:flex;flex-direction:column;gap:26px}
.csl-mistake-sec-title{margin:0 0 12px;color:#f3f6f8;font-size:20px;font-weight:720;line-height:1.4;letter-spacing:-.01em}
.csl-orig-card{padding:16px 18px;border:1px solid rgba(255,255,255,.1);border-radius:14px;background:#1d2125}
.csl-orig-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
.csl-orig-kicker{font-size:11.5px;font-weight:650;letter-spacing:.07em;color:#93a2ad}
.csl-orig-badges{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.csl-sev-badge{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:650;border:1px solid transparent}
.csl-sev-badge.is-severe{color:#ff9ba9;background:rgba(240,104,126,.14);border-color:rgba(240,104,126,.34)}
.csl-sev-badge.is-moderate{color:#f6c276;background:rgba(239,162,76,.14);border-color:rgba(239,162,76,.34)}
.csl-sev-badge.is-minor{color:#6ee2b2;background:rgba(66,204,146,.13);border-color:rgba(66,204,146,.32)}
.csl-score-pill{display:inline-flex;align-items:center;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600;color:#ff9ba9;background:rgba(240,104,126,.12)}
.csl-orig-prompt{margin:0 0 12px;color:#f2f5f7;font-size:15.5px;line-height:1.72;font-weight:550;white-space:pre-wrap}
.csl-orig-opts{display:flex;flex-direction:column;gap:6px;margin:0 0 14px}
.csl-orig-opt{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:9px;border:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.02);font-size:14.2px;line-height:1.6;color:#b8c2ca}
.csl-orig-opt.is-correct{border-color:rgba(68,205,146,.28);background:rgba(68,205,146,.08);color:#6fe4b2}
.csl-orig-opt.is-extra{border-color:rgba(240,104,126,.35);background:rgba(240,104,126,.1);color:#ff9ba9}
.csl-orig-opt.is-missed{border-color:rgba(239,162,76,.35);background:rgba(239,162,76,.09);color:#f8cb86}
.csl-orig-opt-left{display:flex;align-items:flex-start;gap:7px;min-width:0;flex:1}
.csl-orig-opt-icon{flex:0 0 auto;font-weight:700;width:16px;text-align:center}
.csl-orig-opt-tag{flex:0 0 auto;padding:1px 7px;border-radius:6px;font-size:11px;font-weight:650}
.csl-orig-opt.is-extra .csl-orig-opt-tag{background:rgba(240,104,126,.22);color:#ffc2cb}
.csl-orig-opt.is-missed .csl-orig-opt-tag{background:rgba(239,162,76,.22);color:#ffe0b0}
.csl-orig-compare{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding-top:12px;border-top:1px solid rgba(255,255,255,.08)}
.csl-orig-ans-col{display:flex;flex-direction:column;gap:2px}
.csl-orig-ans-col span{font-size:11.8px;color:#93a2ad}
.csl-orig-ans-col strong{font-size:18px;font-weight:750;line-height:1.35;overflow-wrap:anywhere}
.csl-orig-ans-col.is-yours strong{color:#f47d90}
.csl-orig-ans-col.is-right strong{color:#4ad499}

.csl-mistake-explain{margin-top:14px}
.csl-mistake-explain-h{margin:0 0 8px;color:#f2f5f7;font-size:17.5px;font-weight:700;line-height:1.45}
.csl-pitfall{margin:0 0 12px;padding:10px 13px;border-left:3px solid #f07488;border-radius:0 10px 10px 0;background:rgba(240,116,136,.1);color:#ffd6dc;font-size:14.6px;line-height:1.7}
.csl-pitfall b{color:#ff9ba9;margin-right:4px}
.csl-mistake-body{margin:0;color:#e4eaee;font-size:15.2px;line-height:1.78;white-space:pre-wrap}
.csl-remedial-bar{margin-top:12px;padding:9px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.03);display:flex;align-items:flex-start;gap:8px;font-size:13.5px;line-height:1.65;color:#dbe4ea}
.csl-remedial-bar.is-required{border-color:rgba(239,162,76,.35);background:rgba(239,162,76,.08);color:#fce3bd}
.csl-remedial-bar.is-skipped{border-color:rgba(70,207,149,.3);background:rgba(70,207,149,.07);color:#c7f3df}

/* 累计学习成绩与趋势折线图 */
.csl-dash-title{margin:28px 0 10px;color:#f3f6f8;font-size:20px;font-weight:720;line-height:1.4}
.csl-stats-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
.csl-stats-kpi{display:flex;flex-direction:column;gap:2px}
.csl-stats-kpi-label{font-size:12px;color:#99a8b3}
.csl-stats-kpi-val{font-size:28px;font-weight:760;line-height:1.2;font-variant-numeric:tabular-nums;color:#f4f7f9}
.csl-stats-kpi.is-accent .csl-stats-kpi-val{color:#48d197}
.csl-stats-kpi-sub{font-size:12.2px;color:#9aa8b3;font-variant-numeric:tabular-nums}
.csl-stats-kpi-delta{font-size:11.8px;color:#48d197;font-weight:600}
.csl-trend-box{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
.csl-trend-title{font-size:12.5px;color:#a8b6c0;font-weight:600;margin-bottom:8px}
.csl-trend-svg{display:block;width:100%;height:auto;overflow:visible}
.csl-stats-rows{margin-top:14px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:7px}
.csl-stats-row{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13.6px}
.csl-stats-row-label{color:#a8b5be}
.csl-stats-row-val{font-weight:650;color:#eef3f6;font-variant-numeric:tabular-nums}
.csl-stats-row-val.is-ok{color:#48d197}
.csl-stats-row-val.is-warn{color:#f3b562}
.csl-stats-row-val.is-err{color:#f47d90}
.csl-stats-row-val.is-accent{color:#6ec3e8}

/* 章节与全课程学习进度 */
.csl-prog-head{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
.csl-prog-head-copy{flex:1 1 200px;min-width:0}
.csl-prog-ch-title{margin:0;font-size:19px;font-weight:720;color:#f3f7f9;line-height:1.38}
.csl-prog-ch-sub{margin:4px 0 0;font-size:12.8px;color:#9aa8b3}
.csl-prog-units{margin:16px 0 0;padding:12px 0 0;border-top:1px solid rgba(255,255,255,.08);display:flex;flex-direction:column;gap:9px}
.csl-prog-unit{display:flex;align-items:center;justify-content:space-between;gap:12px}
.csl-prog-unit-left{display:flex;align-items:flex-start;gap:10px;min-width:0;flex:1}
.csl-prog-dot{width:9px;height:9px;border-radius:50%;margin-top:6px;flex:0 0 auto;background:#596670}
.csl-prog-unit.is-passed .csl-prog-dot{background:#48d197;box-shadow:0 0 8px rgba(72,209,151,.45)}
.csl-prog-unit.is-review .csl-prog-dot{background:#efa24c;box-shadow:0 0 8px rgba(239,162,76,.4)}
.csl-prog-unit.is-next .csl-prog-dot,.csl-prog-unit.is-current .csl-prog-dot{background:#52b8e8;box-shadow:0 0 8px rgba(82,184,232,.45)}
.csl-prog-unit-name{font-size:14px;font-weight:600;color:#edf2f5;line-height:1.45}
.csl-prog-unit-meta{font-size:11.8px;color:#8f9ea9}
.csl-prog-unit-status{flex:0 0 auto;font-size:12px;font-weight:600;color:#93a2ad}
.csl-prog-unit.is-passed .csl-prog-unit-status{color:#48d197}
.csl-prog-unit.is-review .csl-prog-unit-status{color:#f3b562}
.csl-prog-unit.is-next .csl-prog-unit-status,.csl-prog-unit.is-current .csl-prog-unit-status{color:#6ec3e8}

.csl-course-prog{margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,.08)}
.csl-course-prog-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px}
.csl-course-prog-title{font-size:15px;font-weight:700;color:#f1f5f8}
.csl-course-prog-sub{font-size:12px;color:#95a4af;margin-left:8px;font-weight:400}
.csl-course-prog-pct{font-size:18px;font-weight:750;color:#5fd0de;font-variant-numeric:tabular-nums}
.csl-course-bar{height:8px;border-radius:999px;background:rgba(255,255,255,.1);overflow:hidden}
.csl-course-bar-fill{height:100%;border-radius:999px;background:linear-gradient(90deg,#3ec9a7 0%,#4cb4e7 100%);transition:width .4s ease}
.csl-course-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px 12px;margin-top:14px}
.csl-course-metrics.is-cols-1{grid-template-columns:minmax(0,1fr)}
.csl-course-metrics.is-cols-2{grid-template-columns:repeat(2,minmax(0,1fr))}
.csl-course-metric{display:flex;flex-direction:column;justify-content:center;gap:3px;min-width:0;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.025)}
.csl-course-metric b{font-size:19px;font-weight:740;line-height:1.3;color:#f2f6f9;font-variant-numeric:tabular-nums;overflow-wrap:break-word;word-break:keep-all}
.csl-course-metric.is-compact b{font-size:14.5px;font-weight:650;line-height:1.45}
.csl-course-metric span{font-size:12px;line-height:1.4;color:#92a1ac;overflow-wrap:break-word}
.csl-prog-foot{margin:12px 0 0;padding-top:10px;border-top:1px solid rgba(255,255,255,.06);font-size:12px;color:#8e9ca6}

/* 继续学习一键操作条 */
.csl-actions-bar{margin:22px 0 0;padding:16px 18px;border:1px solid rgba(82,193,214,.28);border-radius:14px;background:linear-gradient(135deg,rgba(45,146,174,.14),rgba(28,35,41,.72));display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.csl-actions-copy{flex:1 1 200px;min-width:0}
.csl-actions-copy strong{display:block;font-size:14.5px;font-weight:650;color:#eff7fa}
.csl-actions-copy span{display:block;margin-top:2px;font-size:12.5px;color:#a5b7c2}
.csl-actions-btns{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.csl-continue-btn{appearance:none;display:inline-flex;align-items:center;gap:7px;padding:10px 22px;border:1px solid #4cc2d6;border-radius:999px;background:linear-gradient(135deg,#257c94 0%,#2d96ae 100%);color:#f7fdff;font:inherit;font-size:14.5px;font-weight:650;cursor:pointer;box-shadow:0 8px 20px rgba(24,104,126,.32);transition:transform .14s,background .14s,box-shadow .14s}
.csl-continue-btn:hover:not(:disabled){background:linear-gradient(135deg,#2c8da8 0%,#35a9c4 100%);transform:translateY(-1px);box-shadow:0 10px 24px rgba(24,104,126,.42)}
.csl-continue-btn:disabled{opacity:.55;cursor:not-allowed;transform:none}
.csl-continue-btn.is-sent{background:#216c53;border-color:#44b98d;box-shadow:none}
.csl-action-secondary{appearance:none;padding:8px 14px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:rgba(255,255,255,.04);color:#dce6ec;font:inherit;font-size:13px;font-weight:550;cursor:pointer;transition:background .14s,border-color .14s}
.csl-action-secondary:hover:not(:disabled){background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.35);color:#fff}
.csl-action-secondary:disabled{opacity:.48;cursor:not-allowed}
@media (max-width:600px){
  .csl-orig-compare,.csl-stats-kpis{grid-template-columns:minmax(0,1fr)}
  .csl-course-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
}

/* ==================== v3.26：同步 DSH 外观 + 透明背景（兼容壁纸/美化插件）+ 完整浅色/深色主题 ==================== */
.csl-root{
  --csl-stroke-halo:#141a1e;
  --csl-card-bg:color-mix(in srgb,var(--dsw-alias-bg-layer-2,rgba(24,31,39,.78)) 64%,rgba(16,22,29,.34));
  --csl-card-bg-2:rgba(255,255,255,.04);
  --csl-card-border:var(--dsw-alias-border-subtle,rgba(255,255,255,.11));
  --csl-card-blur:blur(10px);
  --csl-card-shadow:0 10px 26px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.045);
  --csl-code-bg:rgba(14,19,24,.72);
  --csl-input-bg:rgba(255,255,255,.04);
  --csl-opt-bg:rgba(255,255,255,.032);
  --csl-opt-hover:rgba(255,255,255,.075);
  --csl-sticky-bg:#212930;
  --csl-trend-grid:rgba(255,255,255,.09);
  --csl-trend-tick:#8da0ad;
  --csl-trend-val:#dce8f2;
  --csl-trend-label:#9aaab5;
  --csl-trend-dot-stroke:#1a1e22;
  --csl-curve-grid:rgba(255,255,255,.16);
  --csl-curve-text:#b8c4cc;
  --csl-faint:#8d9aa4;
  background:transparent;
}
.csl-root[data-csl-sync="true"][data-csl-theme="dark"]{
  --csl-ink:var(--dsw-alias-label-primary,#ececec);
  --csl-strong:var(--dsw-alias-label-primary,#f5f7f9);
  --csl-muted:var(--dsw-alias-label-secondary,#aeb7bf);
  --csl-faint:var(--dsw-alias-label-tertiary,#8d9aa4);
  --csl-line:var(--dsw-alias-border-subtle,rgba(255,255,255,.1));
  color:var(--csl-ink);
  color-scheme:dark;
}
.csl-root[data-csl-sync="false"][data-csl-theme="dark"]{
  --csl-ink:#ececec;--csl-strong:#f5f7f9;--csl-muted:#aeb7bf;--csl-faint:#8d9aa4;--csl-line:rgba(255,255,255,.1);
  --csl-card-bg:rgba(22,28,36,.62);--csl-card-border:rgba(255,255,255,.11);
  color:var(--csl-ink);color-scheme:dark;
}
.csl-root[data-csl-surface="transparent"]{background:transparent}
.csl-root[data-csl-surface="transparent"] .csl-loading{background:transparent}
.csl-root[data-csl-surface="solid"][data-csl-theme="dark"]{
  background:#181818;border-radius:14px;
  --csl-card-bg:linear-gradient(180deg,#20252a 0%,#1a1e22 100%);
  --csl-card-blur:none;
  --csl-code-bg:#12171a;
}
.csl-root[data-csl-surface="solid"][data-csl-theme="dark"] .csl-loading{background:#181818;border-radius:14px}

/* 深色透明模式：内层卡片采用通透玻璃层次，兼容 DSH Wallpaper Engine 及其他美化插件 */
.csl-root[data-csl-surface="transparent"] :is(.csl-grade-card,.csl-stats-card,.csl-progress-card,.csl-visual,.csl-visual-timeline,.csl-formula-expr,.csl-lab,.csl-orig-card,.csl-challenge,.csl-actions-bar,.csl-figure,.csl-upload-box,.csl-upload-card,.csl-update-bar){
  background:var(--csl-card-bg);
  border-color:var(--csl-card-border);
  box-shadow:var(--csl-card-shadow);
  backdrop-filter:var(--csl-card-blur);
  -webkit-backdrop-filter:var(--csl-card-blur);
}
.csl-root[data-csl-surface="transparent"] .csl-code,
.csl-root[data-csl-surface="transparent"] .csl-code-no,
.csl-root[data-csl-surface="transparent"] .csl-img-frame,
.csl-root[data-csl-surface="transparent"] .csl-img-compare-frame,
.csl-root[data-csl-surface="transparent"] .csl-html-frame{
  background:var(--csl-code-bg);
}
.csl-root[data-csl-surface="transparent"] .csl-figure figcaption{background:var(--csl-card-bg-2)}
.csl-root[data-csl-surface="transparent"] .csl-tl-track{background:var(--csl-card-bg-2);border-color:var(--csl-card-border)}
.csl-root[data-csl-surface="transparent"] .csl-tl-status,
.csl-root[data-csl-surface="transparent"] .csl-ch-tier,
.csl-root[data-csl-surface="transparent"] .csl-labv-weights{background:var(--csl-card-bg-2);border-color:var(--csl-card-border)}
.csl-root[data-csl-surface="transparent"] .csl-cmp-table tbody th,
.csl-root[data-csl-surface="transparent"] .csl-cmp-table thead th:first-child{background:var(--csl-sticky-bg)}
.csl-root[data-csl-sync="true"][data-csl-theme="dark"] :is(.csl-title,.csl-point-title,.csl-thesis-text,.csl-quiz-title,.csl-lab-title,.csl-visual-title,.csl-mistake-sec-title,.csl-dash-title,.csl-prog-ch-title,.csl-grade-score-num,.csl-stats-kpi-val,.csl-course-prog-title,.csl-course-metric b,.csl-actions-copy strong){color:var(--csl-strong);-webkit-text-fill-color:var(--csl-strong)}
.csl-root[data-csl-sync="true"][data-csl-theme="dark"] :is(.csl-point-text,.csl-step-text,.csl-qprompt,.csl-grade-summary,.csl-mistake-body,.csl-formula-note,.csl-orig-prompt,.csl-ch-context){color:var(--csl-ink)}
.csl-root[data-csl-sync="true"][data-csl-theme="dark"] :is(.csl-subtitle,.csl-legend,.csl-visual-lead,.csl-visual-note,.csl-quiz-prompt,.csl-draft,.csl-grade-score-label,.csl-grade-score-max,.csl-grade-count span,.csl-stats-kpi-label,.csl-stats-kpi-sub,.csl-stats-row-label,.csl-prog-ch-sub,.csl-course-metric span,.csl-actions-copy span){color:var(--csl-muted)}

/* ==================== 浅色主题完整配色（同步 DSH 浅色 / 浅色玻璃壁纸 / 手动浅色） ==================== */
.csl-root[data-csl-theme="light"]{
  --csl-ink:#1f242b;
  --csl-strong:#11161d;
  --csl-muted:#52606e;
  --csl-faint:#6b7a89;
  --csl-line:rgba(15,23,42,.12);
  --csl-blue:#0b6ba8;
  --csl-red:#c4374a;
  --csl-stroke-halo:rgba(255,255,255,.92);
  --csl-card-bg:rgba(255,255,255,.78);
  --csl-card-bg-2:rgba(15,23,42,.038);
  --csl-card-border:rgba(15,23,42,.11);
  --csl-card-blur:blur(10px);
  --csl-card-shadow:0 8px 24px rgba(15,23,42,.06),inset 0 1px 0 rgba(255,255,255,.7);
  --csl-code-bg:rgba(241,245,249,.88);
  --csl-input-bg:rgba(255,255,255,.76);
  --csl-opt-bg:rgba(15,23,42,.028);
  --csl-opt-hover:rgba(15,23,42,.062);
  --csl-sticky-bg:#edf2f7;
  --csl-trend-grid:rgba(15,23,42,.11);
  --csl-trend-tick:#5b6a78;
  --csl-trend-val:#1e293b;
  --csl-trend-label:#52606e;
  --csl-trend-dot-stroke:#ffffff;
  --csl-curve-grid:rgba(15,23,42,.14);
  --csl-curve-text:#475569;
  color:var(--csl-ink);
  color-scheme:light;
}
.csl-root[data-csl-sync="true"][data-csl-theme="light"]{
  --csl-ink:var(--dsw-alias-label-primary,#1f242b);
  --csl-strong:var(--dsw-alias-label-primary,#11161d);
  --csl-muted:var(--dsw-alias-label-secondary,#52606e);
  --csl-faint:var(--dsw-alias-label-tertiary,#6b7a89);
  --csl-line:var(--dsw-alias-border-subtle,rgba(15,23,42,.12));
  --csl-card-bg:color-mix(in srgb,var(--dsw-alias-bg-layer-2,rgba(255,255,255,.84)) 72%,rgba(255,255,255,.46));
  --csl-card-border:var(--dsw-alias-border-subtle,rgba(15,23,42,.12));
}
.csl-root[data-csl-surface="solid"][data-csl-theme="light"]{
  background:#ffffff;
  border:1px solid rgba(15,23,42,.09);
  border-radius:14px;
  --csl-card-bg:linear-gradient(180deg,#f9fbfd 0%,#f2f6f9 100%);
  --csl-card-blur:none;
  --csl-code-bg:#f4f7fa;
}
.csl-root[data-csl-surface="solid"][data-csl-theme="light"] .csl-loading{background:#ffffff;color:var(--csl-muted);border-radius:14px}
.csl-root[data-csl-theme="light"] .csl-loading{color:var(--csl-muted)}
.csl-root[data-csl-theme="light"] .csl-hero,
.csl-root[data-csl-theme="light"] .csl-point,
.csl-root[data-csl-theme="light"] .csl-quiz,
.csl-root[data-csl-theme="light"] .csl-quiz-foot,
.csl-root[data-csl-theme="light"] .csl-grade-list,
.csl-root[data-csl-theme="light"] .csl-orig-compare,
.csl-root[data-csl-theme="light"] .csl-trend-box,
.csl-root[data-csl-theme="light"] .csl-stats-rows,
.csl-root[data-csl-theme="light"] .csl-prog-units,
.csl-root[data-csl-theme="light"] .csl-course-prog,
.csl-root[data-csl-theme="light"] .csl-prog-foot,
.csl-root[data-csl-theme="light"] .csl-more{border-color:var(--csl-line)}

.csl-root[data-csl-theme="light"] :is(.csl-title,.csl-point-title,.csl-thesis-text,.csl-quiz-title,.csl-lab-title,.csl-visual-title,.csl-mistake-sec-title,.csl-mistake-explain-h,.csl-dash-title,.csl-prog-ch-title,.csl-prog-unit-name,.csl-grade-score-num,.csl-stats-kpi-val,.csl-stats-row-val,.csl-course-prog-title,.csl-course-metric b,.csl-actions-copy strong,.csl-ch-title,.csl-upload-title,.csl-qno,.csl-ev-number,.csl-mult b,.csl-tl-clock b,.csl-tl-track-name,.csl-sq-actor b,.csl-sq-detail b,.csl-tree-name,.csl-cu-text span,.csl-img-spotnote b,.csl-labv-cvalue,.csl-labv-barval){
  color:var(--csl-strong);-webkit-text-fill-color:var(--csl-strong);
}
.csl-root[data-csl-theme="light"] :is(.csl-point-text,.csl-step-text,.csl-qprompt,.csl-formula-note,.csl-grade-summary,.csl-mistake-body,.csl-orig-prompt,.csl-ch-context,.csl-ch-givens-list,.csl-ch-questions,.csl-ch-hint,.csl-ch-answer,.csl-legacy-givens,.csl-flow-detail-text,.csl-sq-detail p,.csl-code-explain p,.csl-img-spotnote p,.csl-tl-status>p,.csl-tl-rowlabel,.csl-tl-scrub-head,.csl-tl-legend,.csl-labv-clabel,.csl-labv-whead,.csl-labv-plabel,.csl-plot-legend,.csl-plot-readout-item,.csl-plot-readout-x,.csl-mx-plabel,.csl-mx-cell,.csl-lanes-shared-items){
  color:var(--csl-ink);
}
.csl-root[data-csl-theme="light"] :is(.csl-subtitle,.csl-legend,.csl-visual-lead,.csl-visual-note,.csl-quiz-prompt,.csl-qtype,.csl-draft,.csl-answer-preview,.csl-lab-hint,.csl-mini-label,.csl-scene-tick,.csl-ev-unit,.csl-mult,.csl-ticks,.csl-status,.csl-grade-score-label,.csl-grade-score-max,.csl-grade-count span,.csl-ring-sub,.csl-orig-kicker,.csl-orig-ans-col span,.csl-stats-kpi-label,.csl-stats-kpi-sub,.csl-stats-row-label,.csl-trend-title,.csl-prog-ch-sub,.csl-prog-unit-meta,.csl-prog-unit-status,.csl-course-prog-sub,.csl-course-metric span,.csl-prog-foot,.csl-actions-copy span,.csl-ch-qhead,.csl-ch-tier-meta,.csl-upload-sub,.csl-upload-meta,.csl-tl-clock span,.csl-tl-clockhint,.csl-tl-axis span,.csl-tl-scrub-head span:last-child,.csl-flow-count,.csl-cmp-note,.csl-labv-whead span:last-child,.csl-labv-barnum,.csl-labv-note,.csl-mx-note,.csl-mx-output-label,.csl-mx-output-note,.csl-mem-hint,.csl-mem-addr,.csl-mem-foot,.csl-tree-label small,.csl-sq-actor span,.csl-sq-hint,.csl-code-note,.csl-img-missing,.csl-img-spothint,.csl-img-caption,.csl-img-caption small,.csl-html-hint,.csl-more summary span){
  color:var(--csl-muted);
}
.csl-root[data-csl-theme="light"] .csl-legend b,
.csl-root[data-csl-theme="light"] .csl-draft b{color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-point-index{border-color:rgba(14,124,153,.24);background:rgba(14,124,153,.09);color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-point-sub{color:#0e6f8c}
.csl-root[data-csl-theme="light"] .csl-step-no{background:rgba(15,23,42,.07);color:#475569;border-color:rgba(15,23,42,.12)}
.csl-root[data-csl-theme="light"] .csl-step-math{background:rgba(14,124,153,.06);border-left-color:var(--csl-a);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-point-conclusion{background:linear-gradient(90deg,rgba(14,124,153,.11),rgba(14,124,153,.02));color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-math-inline,
.csl-root[data-csl-theme="light"] .csl-math-fallback{color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-hl{background:rgba(217,119,6,.16);border-bottom-color:rgba(180,83,9,.45);color:#92400e;-webkit-text-fill-color:#92400e}
.csl-root[data-csl-theme="light"] .csl-sem-blue{color:#0b6ba8;text-decoration-color:rgba(11,107,168,.38)}
.csl-root[data-csl-theme="light"] .csl-sem-red{color:#c4374a;text-decoration-color:rgba(196,55,74,.38)}

/* 浅色卡片与图解容器 */
.csl-root[data-csl-theme="light"] :is(.csl-grade-card,.csl-stats-card,.csl-progress-card,.csl-visual,.csl-visual-timeline,.csl-formula-expr,.csl-lab,.csl-orig-card,.csl-figure,.csl-upload-card){
  background:var(--csl-card-bg);
  border-color:var(--csl-card-border);
  box-shadow:var(--csl-card-shadow);
}
.csl-root[data-csl-theme="light"] .csl-figure figcaption{background:rgba(15,23,42,.03);border-top-color:var(--csl-line);color:var(--csl-muted)}
.csl-root[data-csl-theme="light"] .csl-trap{background:linear-gradient(100deg,rgba(220,53,69,.095),rgba(220,53,69,.025) 78%);border-left-color:#c83e4d;color:#4a1a20}
.csl-root[data-csl-theme="light"] .csl-trap-title{color:#b92b3b}
.csl-root[data-csl-theme="light"] .csl-trap-text{color:#3f1d22}
.csl-root[data-csl-theme="light"] .csl-visual-badge{border-color:rgba(14,124,153,.28);background:rgba(14,124,153,.1);color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-visual-badge:before{background:#0e7c99;box-shadow:0 0 6px rgba(14,124,153,.45)}
.csl-root[data-csl-theme="light"] .csl-visual-note{border-top-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-zoom-button{background:rgba(255,255,255,.88);border-color:rgba(15,23,42,.18);color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-zoom-button:hover{background:#ffffff;border-color:#0e7c99}
.csl-root[data-csl-theme="light"] .csl-zoom-frame:popover-open,
.csl-root[data-csl-theme="light"] .csl-zoom-frame:fullscreen{background:#ffffff;color:var(--csl-ink);border-color:rgba(15,23,42,.18)}
.csl-root[data-csl-theme="light"] .csl-zoom-frame:popover-open::backdrop{background:rgba(15,23,42,.48)}

/* 浅色时间轴、流程图、对比表、矩阵、曲线、树、时序、代码、分层、实验台 */
.csl-root[data-csl-theme="light"] .csl-tl-track{background:rgba(15,23,42,.028);border-color:rgba(15,23,42,.09);box-shadow:none}
.csl-root[data-csl-theme="light"] .csl-tl-lane{background:rgba(15,23,42,.06);box-shadow:inset 0 0 0 1px rgba(15,23,42,.06)}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-compute{background:rgba(14,124,153,.2);border-color:rgba(14,124,153,.52);color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-io{background:rgba(217,119,6,.18);border-color:rgba(217,119,6,.52);color:#5c2d06}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-wait{background:rgba(201,54,74,.18);border-color:rgba(201,54,74,.5);color:#6b1322}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-system{background:rgba(112,72,184,.18);border-color:rgba(112,72,184,.5);color:#3b1e73}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-done{background:rgba(22,138,92,.18);border-color:rgba(22,138,92,.5);color:#0b4a31}
.csl-root[data-csl-theme="light"] .csl-tl-seg.tone-idle{background:rgba(15,23,42,.035);border-color:rgba(15,23,42,.2);color:#5b6a78}
.csl-root[data-csl-theme="light"] .csl-tl-seg[data-series="b"]{background:rgba(112,72,184,.24);border-color:#7c52cc;color:#2f175c}
.csl-root[data-csl-theme="light"] .csl-tl-seg[data-series="c"]{background:rgba(180,105,14,.22);border-color:#c67618;color:#4f2804}
.csl-root[data-csl-theme="light"] .csl-tl-seg.is-active{box-shadow:inset 0 0 0 1.5px rgba(15,23,42,.55),0 3px 10px rgba(15,23,42,.15);filter:brightness(.96) saturate(1.15)}
.csl-root[data-csl-theme="light"] .csl-tl-cursor-line{background:#0f172a;box-shadow:0 0 0 1.5px rgba(255,255,255,.78),0 0 8px rgba(15,23,42,.28)}
.csl-root[data-csl-theme="light"] .csl-tl-cursor-line:before{background:#0f172a;filter:none}
.csl-root[data-csl-theme="light"] .csl-tl-cursor-line:after{background:#0f172a;box-shadow:0 0 0 2px #ffffff}
.csl-root[data-csl-theme="light"] .csl-tl-marker-label{background:rgba(201,54,74,.12);border-color:rgba(201,54,74,.4);color:#9f1b30;box-shadow:none}
.csl-root[data-csl-theme="light"] .csl-tl-marker-label:hover{background:rgba(201,54,74,.2);border-color:rgba(201,54,74,.65)}
.csl-root[data-csl-theme="light"] .csl-tl-total{color:#334155}
.csl-root[data-csl-theme="light"] .csl-tl-total.is-late{color:#c9364a}
.csl-root[data-csl-theme="light"] .csl-tl-total.is-ontime{color:#15803d}
.csl-root[data-csl-theme="light"] .csl-tl-range::-webkit-slider-runnable-track{background:linear-gradient(90deg,#0e7c99 var(--csl-pct,0%),rgba(15,23,42,.16) var(--csl-pct,0%))}
.csl-root[data-csl-theme="light"] .csl-tl-range::-webkit-slider-thumb{border-color:#0e7c99;box-shadow:0 1px 6px rgba(15,23,42,.28)}
.csl-root[data-csl-theme="light"] .csl-tl-status{background:rgba(15,23,42,.03);border-color:rgba(15,23,42,.08)}
.csl-root[data-csl-theme="light"] .csl-tl-status>b{color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-compute{color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-io{color:#b45309}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-wait{color:#c4374a}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-system{color:#6d3fb5}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-done{color:#15803d}
.csl-root[data-csl-theme="light"] .csl-tl-status .tone-text-idle{color:#64748b}

.csl-root[data-csl-theme="light"] .csl-flow-node{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.14);color:#334155}
.csl-root[data-csl-theme="light"] .csl-flow-node:hover{border-color:rgba(14,124,153,.55);color:#0f172a}
.csl-root[data-csl-theme="light"] .csl-flow-node.is-active{border-color:#0e7c99;background:rgba(14,124,153,.14);color:#073c4d;box-shadow:0 0 0 3px rgba(14,124,153,.1)}
.csl-root[data-csl-theme="light"] .csl-flow-num{background:rgba(15,23,42,.08)}
.csl-root[data-csl-theme="light"] .csl-flow-node.is-active .csl-flow-num{background:#0e7c99;color:#ffffff}
.csl-root[data-csl-theme="light"] .csl-flow-detail{background:rgba(14,124,153,.055);border-color:rgba(15,23,42,.09);border-left-color:#0e7c99}
.csl-root[data-csl-theme="light"] .csl-flow-btn{background:rgba(255,255,255,.78);border-color:rgba(15,23,42,.16);color:#1f2937}
.csl-root[data-csl-theme="light"] .csl-flow-btn:hover:not(:disabled){border-color:#0e7c99;background:rgba(14,124,153,.1)}

.csl-root[data-csl-theme="light"] .csl-cmp-scroll{border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-cmp-table thead th{background:rgba(14,124,153,.1);border-bottom-color:var(--csl-line);color:#0b637c}
.csl-root[data-csl-theme="light"] .csl-cmp-table td,
.csl-root[data-csl-theme="light"] .csl-cmp-table tbody th{border-top-color:var(--csl-line);color:var(--csl-ink)}
.csl-root[data-csl-theme="light"] .csl-cmp-table tbody th,
.csl-root[data-csl-theme="light"] .csl-cmp-table thead th:first-child{background:var(--csl-sticky-bg);box-shadow:1px 0 rgba(15,23,42,.12);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-cmp-table tbody tr:nth-child(even){background:rgba(15,23,42,.025)}

.csl-root[data-csl-theme="light"] .csl-mx-cell{background:rgba(15,23,42,.045)}
.csl-root[data-csl-theme="light"] .csl-mx-cell.is-head{background:rgba(15,23,42,.09);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-mx-cell.is-num{color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-mx-cell.is-window{background:rgba(14,124,153,.18)!important;box-shadow:inset 0 0 0 1.5px #0e7c99;color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-mx-windowlabel{color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-mx-output{border-color:rgba(14,124,153,.28);background:rgba(14,124,153,.07)}
.csl-root[data-csl-theme="light"] .csl-mx-output-value{color:#0b6d88}

.csl-root[data-csl-theme="light"] .csl-plot-bg{fill:rgba(15,23,42,.025)}
.csl-root[data-csl-theme="light"] .csl-plot-grid{stroke:rgba(15,23,42,.1)}
.csl-root[data-csl-theme="light"] .csl-plot-axis{stroke:rgba(15,23,42,.34)}
.csl-root[data-csl-theme="light"] .csl-plot-tick,
.csl-root[data-csl-theme="light"] .csl-plot-axislabel,
.csl-root[data-csl-theme="light"] .csl-plot-marklabel{fill:#475569}
.csl-root[data-csl-theme="light"] .csl-plot-dot{fill:#ffffff;stroke:#0f172a}
.csl-root[data-csl-theme="light"] .csl-plot-cursor line{stroke:rgba(15,23,42,.35)}
.csl-root[data-csl-theme="light"] .csl-plot-cursor-dot{stroke:#ffffff}
.csl-root[data-csl-theme="light"] .csl-plot-readout{background:rgba(15,23,42,.045)}
.csl-root[data-csl-theme="light"] .csl-curve{background:rgba(15,23,42,.04)}
.csl-root[data-csl-theme="light"] .csl-reset{background:rgba(15,23,42,.05);border-color:rgba(15,23,42,.18);color:var(--csl-ink)}
.csl-root[data-csl-theme="light"] .csl-reset:hover{background:rgba(15,23,42,.1);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-status.warn{color:#b45309}

.csl-root[data-csl-theme="light"] .csl-mem-block{background:rgba(14,124,153,.12);border-color:rgba(14,124,153,.38);color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-mem-block.tone-b{background:rgba(217,119,6,.12);border-color:rgba(217,119,6,.38);color:#5c2d06}
.csl-root[data-csl-theme="light"] .csl-mem-block.tone-c{background:rgba(112,72,184,.12);border-color:rgba(112,72,184,.38);color:#3b1e73}
.csl-root[data-csl-theme="light"] .csl-mem-block.tone-d{background:rgba(22,138,92,.12);border-color:rgba(22,138,92,.38);color:#0b4a31}
.csl-root[data-csl-theme="light"] .csl-mem-block.tone-e{background:rgba(201,54,74,.12);border-color:rgba(201,54,74,.38);color:#6b1322}
.csl-root[data-csl-theme="light"] .csl-mem-note{color:rgba(15,23,42,.68)}

.csl-root[data-csl-theme="light"] .csl-tree-edge{stroke:rgba(15,23,42,.24)}
.csl-root[data-csl-theme="light"] .csl-tree-edge.is-path{stroke:#0e7c99}
.csl-root[data-csl-theme="light"] .csl-tree-box{fill:rgba(255,255,255,.85);stroke:rgba(15,23,42,.2)}
.csl-root[data-csl-theme="light"] .csl-tree-node.is-path .csl-tree-box{fill:rgba(14,124,153,.12);stroke:#0e7c99}

.csl-root[data-csl-theme="light"] .csl-sq-body{border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-sq-life{background:linear-gradient(180deg,rgba(15,23,42,.04),rgba(15,23,42,.22),rgba(15,23,42,.04))}
.csl-root[data-csl-theme="light"] .csl-sq-label{background:#f1f5f9;color:#1e293b}
.csl-root[data-csl-theme="light"] .csl-sq-msg:hover .csl-sq-label,
.csl-root[data-csl-theme="light"] .csl-sq-msg.is-active .csl-sq-label{background:#e0f2fe;color:#073c4d;box-shadow:0 0 0 1px rgba(14,124,153,.42)}
.csl-root[data-csl-theme="light"] .csl-sq-detail{background:rgba(15,23,42,.035)}
.csl-root[data-csl-theme="light"] .csl-sq-detail-step{color:#0b6d88}

.csl-root[data-csl-theme="light"] .csl-code-step{background:rgba(15,23,42,.04);border-color:rgba(15,23,42,.15);color:#334155}
.csl-root[data-csl-theme="light"] .csl-code-step.is-active{background:rgba(14,124,153,.14);border-color:#0e7c99;color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-code,
.csl-root[data-csl-theme="light"] .csl-code-no{background:var(--csl-code-bg);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-code-line code{color:#1e293b}
.csl-root[data-csl-theme="light"] .csl-code-line.is-hot{background:rgba(14,124,153,.12);box-shadow:inset 2px 0 0 #0e7c99}
.csl-root[data-csl-theme="light"] .csl-code-explain{background:rgba(14,124,153,.07);border-color:rgba(14,124,153,.24)}
.csl-root[data-csl-theme="light"] .csl-code-explain b{color:#0b6d88}

.csl-root[data-csl-theme="light"] .csl-cu-frame{background:rgba(15,23,42,.022);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-cu-box{fill:rgba(255,255,255,.78)}
.csl-root[data-csl-theme="light"] .csl-cu-label{fill:#1e293b}
.csl-root[data-csl-theme="light"] .csl-cu-label.tone-a{fill:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-cu-label.tone-b{fill:#b45309}
.csl-root[data-csl-theme="light"] .csl-cu-label.tone-c{fill:#6d3fb5}
.csl-root[data-csl-theme="light"] .csl-cu-label.tone-d{fill:#15803d}
.csl-root[data-csl-theme="light"] .csl-cu-label.tone-e{fill:#c4374a}
.csl-root[data-csl-theme="light"] .csl-cu-arrowlabel{fill:#334155}
.csl-root[data-csl-theme="light"] .csl-html-frame,
.csl-root[data-csl-theme="light"] .csl-img-frame,
.csl-root[data-csl-theme="light"] .csl-img-compare-frame{background:var(--csl-code-bg);border-color:var(--csl-line)}

.csl-root[data-csl-theme="light"] .csl-lanes-frame,
.csl-root[data-csl-theme="light"] .csl-lane{background:rgba(15,23,42,.02);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-lanes-shared{background:linear-gradient(180deg,rgba(14,124,153,.14),rgba(14,124,153,.05));border-color:rgba(14,124,153,.32)}
.csl-root[data-csl-theme="light"] .csl-lanes-shared strong{color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-lane-cell{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.1)}
.csl-root[data-csl-theme="light"] .csl-lane-cell.tone-compute{background:rgba(14,124,153,.13);border-color:rgba(14,124,153,.34)}
.csl-root[data-csl-theme="light"] .csl-lane-cell.tone-io{background:rgba(217,119,6,.12);border-color:rgba(217,119,6,.34)}
.csl-root[data-csl-theme="light"] .csl-lane-cell.tone-wait{background:rgba(201,54,74,.12);border-color:rgba(201,54,74,.34)}
.csl-root[data-csl-theme="light"] .csl-lane-cell.tone-system{background:rgba(112,72,184,.12);border-color:rgba(112,72,184,.34)}
.csl-root[data-csl-theme="light"] .csl-lane-cell.tone-done{background:rgba(22,138,92,.12);border-color:rgba(22,138,92,.34)}
.csl-root[data-csl-theme="light"] .csl-lane-foot{border-top-color:var(--csl-line)}

.csl-root[data-csl-theme="light"] .csl-interactive{--glow:#0e7c99}
.csl-root[data-csl-theme="light"] .csl-interactive :is(button,select,input:not([type=range],[type=checkbox])){background:rgba(255,255,255,.85);color:#0f172a;border-color:rgba(15,23,42,.2)}
.csl-root[data-csl-theme="light"] .csl-interactive button:hover:not(:disabled){background:rgba(14,124,153,.12);border-color:#0e7c99}
.csl-root[data-csl-theme="light"] .csl-interactive p{color:var(--csl-ink)}
.csl-root[data-csl-theme="light"] .csl-exp-answer,
.csl-root[data-csl-theme="light"] .csl-exp-outputs>div{background:rgba(255,255,255,.78);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-exp-outputs code{color:#334155}
.csl-root[data-csl-theme="light"] .csl-cells>span,
.csl-root[data-csl-theme="light"] .csl-state-line{background:rgba(255,255,255,.82);border-color:rgba(15,23,42,.16);color:#1e293b}
.csl-root[data-csl-theme="light"] .csl-interactive .is-current{background:rgba(14,124,153,.16);border-color:#0e7c99;color:#073c4d;box-shadow:inset 0 -2px #0e7c99}
.csl-root[data-csl-theme="light"] .csl-labv-weights{background:rgba(15,23,42,.03);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-more summary{color:#0b6d88}

/* 浅色例题、测验答题卡、上传区、批改卡、错题、统计与进度、操作条 */
.csl-root[data-csl-theme="light"] .csl-challenge{background:linear-gradient(180deg,rgba(14,124,153,.09) 0%,rgba(255,255,255,.76) 100%);border-color:rgba(14,124,153,.24)}
.csl-root[data-csl-theme="light"] .csl-ch-badge{background:rgba(14,124,153,.12);border-color:rgba(14,124,153,.3);color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-ch-givens-list{background:rgba(15,23,42,.03);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-table-wrap{background:rgba(255,255,255,.75);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-table th{background:rgba(14,124,153,.1);color:#0b637c;border-bottom-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-table td{color:var(--csl-ink);border-top-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-note{background:rgba(217,119,6,.1);color:#7c3a06}
.csl-root[data-csl-theme="light"] .csl-ch-tier{background:rgba(255,255,255,.7);border-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-tier>summary{color:#1e293b}
.csl-root[data-csl-theme="light"] .csl-ch-tier>summary:hover{background:rgba(15,23,42,.04);color:#0f172a}
.csl-root[data-csl-theme="light"] .csl-ch-tier-body{border-top-color:var(--csl-line)}
.csl-root[data-csl-theme="light"] .csl-ch-subhint{background:rgba(14,124,153,.05);border-color:rgba(14,124,153,.28)}
.csl-root[data-csl-theme="light"] .csl-ch-subhint>summary{color:#0b6d88}
.csl-root[data-csl-theme="light"] .csl-ch-subhint>p{color:var(--csl-ink)}
.csl-root[data-csl-theme="light"] .csl-legacy-givens{background:rgba(14,124,153,.06)}
.csl-root[data-csl-theme="light"] .csl-legacy-givens-tag{background:rgba(14,124,153,.14);color:#0b6d88}

.csl-root[data-csl-theme="light"] .csl-opt{background:var(--csl-opt-bg);color:var(--csl-ink);border-color:rgba(15,23,42,.08)}
.csl-root[data-csl-theme="light"] .csl-opt:hover{background:var(--csl-opt-hover);border-color:rgba(14,124,153,.35);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-opt.is-selected{border-color:#0e7c99;background:rgba(14,124,153,.13);color:#073c4d}
.csl-root[data-csl-theme="light"] .csl-opt.is-selected .csl-opt-key:before{border-color:#0e7c99;background:#0e7c99;box-shadow:inset 0 0 0 2px #ffffff}
.csl-root[data-csl-theme="light"] .csl-num-input,
.csl-root[data-csl-theme="light"] .csl-text-input,
.csl-root[data-csl-theme="light"] .csl-upload-note,
.csl-root[data-csl-theme="light"] .csl-upload-select{background:var(--csl-input-bg);border-color:rgba(15,23,42,.22);color:var(--csl-strong)}
.csl-root[data-csl-theme="light"] .csl-num-input:focus,
.csl-root[data-csl-theme="light"] .csl-text-input:focus,
.csl-root[data-csl-theme="light"] .csl-upload-note:focus{border-color:#0e7c99;background:#ffffff}
.csl-root[data-csl-theme="light"] .csl-upload-box{background:rgba(15,23,42,.025);border-color:rgba(14,124,153,.35)}
.csl-root[data-csl-theme="light"] .csl-upload-btn{background:rgba(14,124,153,.1);border-color:rgba(14,124,153,.38);color:#0b637c}
.csl-root[data-csl-theme="light"] .csl-upload-btn:hover{background:rgba(14,124,153,.18)}
.csl-root[data-csl-theme="light"] .csl-submit{background:#0e7c99;border-color:#0b6880;color:#ffffff;box-shadow:0 6px 16px rgba(14,124,153,.22)}
.csl-root[data-csl-theme="light"] .csl-submit:hover:not(:disabled){background:#0b6982;border-color:#08556a}
.csl-root[data-csl-theme="light"] .csl-submit:disabled{background:rgba(15,23,42,.08);border-color:rgba(15,23,42,.15);color:#64748b}
.csl-root[data-csl-theme="light"] .csl-copy-alt{border-color:rgba(15,23,42,.2);color:#334155}
.csl-root[data-csl-theme="light"] .csl-copy-alt:hover{border-color:rgba(15,23,42,.42);color:#0f172a}
.csl-root[data-csl-theme="light"] .csl-send-msg.is-ok{color:#15803d}
.csl-root[data-csl-theme="light"] .csl-send-msg.is-warn{color:#b45309}
.csl-root[data-csl-theme="light"] .csl-send-msg.is-err{color:#c4374a}

.csl-root[data-csl-theme="light"] .csl-update-bar{background:linear-gradient(90deg,rgba(14,124,153,.12),rgba(14,124,153,.04));border-color:rgba(14,124,153,.3);color:#0f2933}
.csl-root[data-csl-theme="light"] .csl-update-link{background:#0e7c99;border-color:#0b6880;color:#ffffff}
.csl-root[data-csl-theme="light"] .csl-update-ghost{border-color:rgba(15,23,42,.2);color:#334155}
.csl-root[data-csl-theme="light"] .csl-update-ghost:hover{border-color:rgba(15,23,42,.4);color:#0f172a}

.csl-root[data-csl-theme="light"] .csl-ring-bg{stroke:rgba(15,23,42,.1)}
.csl-root[data-csl-theme="light"] .csl-grade-badge{border-color:rgba(14,124,153,.3);background:rgba(14,124,153,.1);color:#0b637c}
.csl-root[data-csl-theme="light"] .csl-grade-badge.is-passed{border-color:rgba(22,138,92,.35);background:rgba(22,138,92,.12);color:#146c43}
.csl-root[data-csl-theme="light"] .csl-grade-badge.is-remedial{border-color:rgba(180,105,14,.35);background:rgba(180,105,14,.12);color:#9a5206}
.csl-root[data-csl-theme="light"] .csl-grade-count.is-ok b,
.csl-root[data-csl-theme="light"] .csl-grade-row.is-ok .csl-grade-row-title,
.csl-root[data-csl-theme="light"] .csl-grade-row.is-ok .csl-grade-status,
.csl-root[data-csl-theme="light"] .csl-orig-ans-col.is-right strong,
.csl-root[data-csl-theme="light"] .csl-stats-kpi.is-accent .csl-stats-kpi-val,
.csl-root[data-csl-theme="light"] .csl-stats-kpi-delta,
.csl-root[data-csl-theme="light"] .csl-stats-row-val.is-ok,
.csl-root[data-csl-theme="light"] .csl-prog-unit.is-passed .csl-prog-unit-status{color:#15803d}
.csl-root[data-csl-theme="light"] .csl-grade-row.is-ok .csl-grade-mark{background:rgba(22,138,92,.15);color:#15803d}
.csl-root[data-csl-theme="light"] .csl-grade-row.is-ok .csl-grade-status{background:rgba(22,138,92,.11)}
.csl-root[data-csl-theme="light"] .csl-grade-count.is-err b,
.csl-root[data-csl-theme="light"] .csl-grade-row.is-err .csl-grade-row-title,
.csl-root[data-csl-theme="light"] .csl-grade-row.is-err .csl-grade-status,
.csl-root[data-csl-theme="light"] .csl-orig-ans-col.is-yours strong,
.csl-root[data-csl-theme="light"] .csl-stats-row-val.is-err{color:#c9364a}
.csl-root[data-csl-theme="light"] .csl-grade-row.is-err .csl-grade-mark{background:rgba(201,54,74,.14);color:#c9364a}
.csl-root[data-csl-theme="light"] .csl-grade-row.is-err .csl-grade-status{background:rgba(201,54,74,.11)}
.csl-root[data-csl-theme="light"] .csl-stats-row-val.is-warn,
.csl-root[data-csl-theme="light"] .csl-prog-unit.is-review .csl-prog-unit-status{color:#b45309}
.csl-root[data-csl-theme="light"] .csl-stats-row-val.is-accent,
.csl-root[data-csl-theme="light"] .csl-prog-unit.is-next .csl-prog-unit-status,
.csl-root[data-csl-theme="light"] .csl-prog-unit.is-current .csl-prog-unit-status,
.csl-root[data-csl-theme="light"] .csl-course-prog-pct{color:#0b6d88}

.csl-root[data-csl-theme="light"] .csl-sev-badge.is-severe,
.csl-root[data-csl-theme="light"] .csl-score-pill{color:#b91c34;background:rgba(201,54,74,.12);border-color:rgba(201,54,74,.3)}
.csl-root[data-csl-theme="light"] .csl-sev-badge.is-moderate{color:#a15106;background:rgba(217,119,6,.13);border-color:rgba(217,119,6,.32)}
.csl-root[data-csl-theme="light"] .csl-sev-badge.is-minor{color:#15803d;background:rgba(22,138,92,.12);border-color:rgba(22,138,92,.3)}
.csl-root[data-csl-theme="light"] .csl-orig-opt{background:rgba(15,23,42,.025);border-color:rgba(15,23,42,.08);color:#334155}
.csl-root[data-csl-theme="light"] .csl-orig-opt.is-correct{background:rgba(22,138,92,.1);border-color:rgba(22,138,92,.32);color:#146c43}
.csl-root[data-csl-theme="light"] .csl-orig-opt.is-extra{background:rgba(201,54,74,.1);border-color:rgba(201,54,74,.32);color:#b91c34}
.csl-root[data-csl-theme="light"] .csl-orig-opt.is-missed{background:rgba(217,119,6,.1);border-color:rgba(217,119,6,.32);color:#9a5206}
.csl-root[data-csl-theme="light"] .csl-orig-opt.is-extra .csl-orig-opt-tag{background:rgba(201,54,74,.16);color:#9f1239}
.csl-root[data-csl-theme="light"] .csl-orig-opt.is-missed .csl-orig-opt-tag{background:rgba(217,119,6,.16);color:#92400e}
.csl-root[data-csl-theme="light"] .csl-pitfall{background:rgba(201,54,74,.085);border-left-color:#c9364a;color:#4a1a22}
.csl-root[data-csl-theme="light"] .csl-pitfall b{color:#b91c34}
.csl-root[data-csl-theme="light"] .csl-remedial-bar{background:rgba(15,23,42,.03);border-color:var(--csl-line);color:var(--csl-ink)}
.csl-root[data-csl-theme="light"] .csl-remedial-bar.is-required{background:rgba(217,119,6,.1);border-color:rgba(217,119,6,.32);color:#7c3a06}
.csl-root[data-csl-theme="light"] .csl-remedial-bar.is-skipped{background:rgba(22,138,92,.09);border-color:rgba(22,138,92,.3);color:#146c43}
.csl-root[data-csl-theme="light"] .csl-course-bar{background:rgba(15,23,42,.1)}
.csl-root[data-csl-theme="light"] .csl-course-metric{background:rgba(15,23,42,.028);border-color:rgba(15,23,42,.09)}
.csl-root[data-csl-theme="light"] .csl-actions-bar{background:linear-gradient(135deg,rgba(14,124,153,.11),rgba(255,255,255,.78));border-color:rgba(14,124,153,.28)}
.csl-root[data-csl-theme="light"] .csl-continue-btn{background:linear-gradient(135deg,#0e7c99 0%,#148faf 100%);border-color:#0b6880;color:#ffffff;box-shadow:0 6px 16px rgba(14,124,153,.24)}
.csl-root[data-csl-theme="light"] .csl-action-secondary{background:rgba(255,255,255,.72);border-color:rgba(15,23,42,.18);color:#1e293b}
.csl-root[data-csl-theme="light"] .csl-action-secondary:hover:not(:disabled){background:#ffffff;border-color:#0e7c99;color:#0b637c}

.csl-trend-grid{stroke:var(--csl-trend-grid)}
.csl-trend-tick{fill:var(--csl-trend-tick)}
.csl-trend-val{fill:var(--csl-trend-val)}
.csl-trend-label{fill:var(--csl-trend-label)}
.csl-trend-dot{stroke:var(--csl-trend-dot-stroke)}
.csl-curve-grid{stroke:var(--csl-curve-grid)}
.csl-curve-text{fill:var(--csl-curve-text)}
/* Offline subject studios */
.csl-root .csl-studio{--panel:#192530;--edge:#ffffff19;--soft:#aecbe50e;--fg:#e4eef6;--muted:#afc1d1;--accent:#60dfcf;--track:#526472;--t1:#ffbc71;--t2:#baabff;--t3:#ff8fab;--t4:#81caff;--t5:#b4da86;color-scheme:dark;color:var(--fg);min-width:0;overflow-wrap:anywhere;container-type:inline-size}
.csl-root[data-csl-theme=light] .csl-studio{--panel:#f6f9fc;--edge:#0f172a1f;--soft:#3267800b;--fg:#19334b;--muted:#476176;--accent:#007568;--track:#c2d3df;--t1:#994d04;--t2:#6244c3;--t3:#b12250;--t4:#09639c;--t5:#456f12;color-scheme:light}
.csl-studio,.csl-studio *{font-variant-numeric:tabular-nums;box-sizing:border-box;min-width:0}
.csl-root .csl-studio .csl-visual[data-visual=studio]{background:linear-gradient(145deg,var(--soft),transparent 65%),var(--panel);border:1px solid var(--edge);color:var(--fg);border-radius:16px;padding:18px;display:grid;gap:18px;grid-template-columns:minmax(0,1fr)}
.csl-root[data-csl-surface=transparent] .csl-studio .csl-visual[data-visual=studio]{background:color-mix(in srgb,var(--panel) 79%,transparent);backdrop-filter:blur(18px)}
.csl-studio-stack,.csl-studio-params{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.csl-studio-stage,.csl-studio-detail,.csl-studio-sentence,.csl-studio-params{display:block;width:100%;border:1px solid var(--edge);border-radius:14px;background:radial-gradient(ellipse at 45% 12%,color-mix(in srgb,var(--accent) 6%,transparent),transparent 78%),var(--soft)}
.csl-studio canvas{touch-action:pan-y;cursor:grab;color:var(--fg)}
.csl-studio canvas:active{cursor:grabbing}
.csl-studio-params{display:grid;padding:16px;font-size:14px}
.csl-studio-row,.csl-studio-segments,.csl-studio-values{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.csl-studio-row[role=group]{justify-content:space-between}
.csl-studio-items{max-height:125px;overflow:auto}
.csl-studio-info{display:grid;gap:9px;line-height:1.65;color:var(--muted);font-size:14px}
.csl-studio-values{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr))}
.csl-studio-values span,.csl-studio output,.csl-studio-detail b{background:color-mix(in srgb,var(--accent) 9%,transparent);color:var(--accent);border-radius:9px;padding:6px 10px;font-size:13px;font-weight:600}
.csl-studio-values span{align-self:stretch;display:flex;align-items:center}
.csl-studio-param{display:grid;align-items:center;grid-template-columns:minmax(115px,1fr) 76px 2fr;gap:12px}
.csl-studio output{text-align:center;justify-self:end;padding:3px 8px}
.csl-studio-row output{width:5ch;padding:0;background:none}
.csl-studio-switch{margin:14px 0;font-size:13px}
.csl-studio :is(button,select,textarea),.csl-studio input::file-selector-button{appearance:none;border:1px solid var(--edge);border-radius:10px;background:var(--soft);color:inherit;cursor:pointer;font:600 13px/1.45 system-ui;padding:7px 12px;transition:transform .16s;max-width:100%;font-variant-numeric:tabular-nums}
.csl-studio select{padding-right:32px;max-width:72%;text-overflow:ellipsis;background:linear-gradient(45deg,transparent 50%,currentColor 50%) right 16px center/5px 5px no-repeat,linear-gradient(135deg,currentColor 50%,transparent 50%) right 11px center/5px 5px no-repeat,var(--panel)}
.csl-studio option{color:var(--fg);background:var(--panel)}
.csl-studio :is(audio,textarea,input[type=file]){width:100%}
.csl-studio textarea{cursor:text;resize:vertical}
.csl-studio :is(button,select):hover,.csl-studio input::file-selector-button:hover{background-color:color-mix(in srgb,var(--accent) 12%,transparent);border-color:var(--accent)}
.csl-studio button:disabled{opacity:.45;cursor:default}
.csl-studio button[aria-pressed=true],.csl-studio button.csl-studio-play{color:var(--panel);background:var(--accent);border-color:transparent}
.csl-root .csl-studio :focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.csl-studio-segments{gap:3px;padding:3px;border:1px solid var(--edge);border-radius:12px}
.csl-studio-segments button{padding:5px 11px;border:0;background:transparent;border-radius:8px}
.csl-studio input[type=range]{appearance:none;display:block;flex:1 1 100px;width:100%;height:28px;border:0;cursor:pointer;margin:0;padding:0;background:transparent;border-radius:12px}
.csl-studio input[type=range]::-webkit-slider-runnable-track{height:5px;border-radius:5px;background:linear-gradient(to right,var(--accent) var(--fill),var(--track) var(--fill))}
.csl-studio input[type=range]::-moz-range-track{height:5px;border-radius:5px;background:linear-gradient(to right,var(--accent) var(--fill),var(--track) var(--fill))}
.csl-studio input[type=range]::-webkit-slider-thumb{appearance:none;margin-top:-5.5px;background:var(--accent);width:16px;height:16px;border-radius:50%;border:2px solid var(--panel);box-shadow:0 1px 6px #12283e55;transition:transform .16s}
.csl-studio input[type=range]:hover::-webkit-slider-thumb{transform:scale(1.18)}
.csl-studio input[type=range]::-moz-range-thumb{background:var(--accent);width:13px;height:13px;border-radius:50%;border:2px solid var(--panel);box-shadow:0 1px 6px #12283e55}
.csl-studio [data-tone="0"]{--tone:var(--accent)}
.csl-studio [data-tone="1"]{--tone:var(--t1)}
.csl-studio [data-tone="2"]{--tone:var(--t2)}
.csl-studio [data-tone="3"]{--tone:var(--t3)}
.csl-studio [data-tone="4"]{--tone:var(--t4)}
.csl-studio [data-tone="5"]{--tone:var(--t5)}
.csl-studio-sentence{padding:14px 20px;font-size:20px;line-height:1.6;white-space:normal}
.csl-studio-detail{padding:18px;line-height:1.65}
.csl-studio-detail b{background:color-mix(in srgb,var(--tone) 12%,transparent);color:var(--tone)}
.csl-studio-detail em{color:var(--tone)}
.csl-studio button.csl-studio-word{display:inline-flex;flex-direction:column;align-items:stretch;vertical-align:top;border:0;background:none;color:var(--fg);font-size:inherit;font-weight:500;padding:0;margin:10px 0;border-radius:6px;white-space:normal;overflow-wrap:anywhere}
.csl-studio-word span{padding:3px 1px;min-width:1em;border-bottom:2px solid var(--tone);border-radius:5px 5px 0 0}
.csl-studio-word small{font:600 12px/1.5 system-ui;color:var(--tone);margin-top:5px;align-self:center;inline-size:100%;max-width:100%}
.csl-studio .csl-studio-word:is(:hover,[aria-pressed=true]){transform:translateY(-2px)}
.csl-studio-word:is(:hover,[aria-pressed=true]) span{background:color-mix(in srgb,var(--tone) 14%,transparent);box-shadow:inset 0 -1px var(--tone),0 3px 12px color-mix(in srgb,var(--tone) 12%,transparent)}
@container(max-width:490px){
 .csl-root .csl-studio .csl-visual[data-visual=studio]{padding:12px}
 .csl-studio-param{grid-template-columns:1fr auto;gap:4px}
 .csl-studio-param input{grid-column:1/-1}
 .csl-studio-sentence{font-size:18px;padding:10px}
 .csl-studio-row:has(input[aria-label=演示进度]) input{order:-2;flex-basis:75%}
 .csl-studio-row:has(input[aria-label=演示进度]) output{order:-1}
 .csl-studio-row{gap:6px}
 .csl-studio-row button{padding:7px 9px}
}

/* 无概览/公式/批改块时，首节不再画第二条顶部分割线与大段留白 */
.csl-body>.csl-points:first-child>.csl-point:first-child{margin-top:0;padding-top:0;border-top:0}

/* 伴读原生侧边对话内的紧凑去模板化：不渲染多余标题、蓝色副标题追问与顶部空白 */
[data-sidechat] .csl-root,[data-course-companion] .csl-root{margin:0;padding:0;background:transparent}
[data-sidechat] .csl-paper,[data-course-companion] .csl-paper{padding:0 !important;max-width:none}
[data-sidechat] .csl-hero,[data-course-companion] .csl-hero{display:none !important}
[data-sidechat] .csl-eyebrow,[data-course-companion] .csl-eyebrow{display:none !important}
[data-sidechat] .csl-point-sub,[data-course-companion] .csl-point-sub{display:none !important}
[data-sidechat] .csl-points:not(:has(.csl-point:nth-child(2))) .csl-point-head,[data-course-companion] .csl-points:not(:has(.csl-point:nth-child(2))) .csl-point-head{display:none !important}
[data-sidechat] .csl-points>.csl-point:first-child,[data-course-companion] .csl-points>.csl-point:first-child{margin-top:0 !important;padding-top:0 !important;border-top:0 !important}
[data-sidechat] .csl-point,[data-course-companion] .csl-point{padding-top:12px}
[data-sidechat] .csl-point+.csl-point,[data-course-companion] .csl-point+.csl-point{margin-top:14px}
[data-sidechat] .csl-point-head,[data-course-companion] .csl-point-head{margin-bottom:6px}
[data-sidechat] .csl-point-title,[data-course-companion] .csl-point-title{font-size:15px}
[data-sidechat] .csl-point-text,[data-course-companion] .csl-point-text{font-size:14.5px;line-height:1.85;margin-top:0}
[data-sidechat] .csl-formula-expr,[data-course-companion] .csl-formula-expr{padding:14px 12px}
.csl-root.is-compact-visual .csl-paper{padding:0 !important;max-width:none}
.csl-root.is-compact-visual .csl-zoom-frame{margin-top:0}

`;

  const PALETTES = {
    teal: { a: '#32a8cc', b: '#32a8cc', lightA: '#0e7c99' },
    amber: { a: '#efa24c', b: '#efa24c', lightA: '#b4690e' },
    violet: { a: '#ad81da', b: '#ad81da', lightA: '#7048b8' },
    rose: { a: '#ff7e91', b: '#ff7e91', lightA: '#c4374a' },
  };

  // ==================== v3.26 外观同步与主题状态管理 ====================
  const APPEARANCE_STORAGE_KEY = 'dsh-course-studio:appearance';
  const DEFAULT_APPEARANCE = { themeMode: 'sync', transparentBg: true };
  let hostCtx = null;
  let hostThemeService = null;

  function getHostThemeService() {
    if (hostThemeService) return hostThemeService;
    try {
      const svc = hostCtx && typeof hostCtx.get === 'function' ? hostCtx.get('theme') : (hostCtx && hostCtx.theme);
      if (svc && typeof svc.getTheme === 'function') {
        hostThemeService = svc;
        return svc;
      }
    } catch (e) { /* ignore */ }
    return null;
  }

  function normalizeAppearance(raw) {
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const themeMode = src.themeMode === 'light' || src.themeMode === 'dark' || src.themeMode === 'sync'
      ? src.themeMode
      : DEFAULT_APPEARANCE.themeMode;
    const transparentBg = typeof src.transparentBg === 'boolean' ? src.transparentBg : DEFAULT_APPEARANCE.transparentBg;
    return { themeMode, transparentBg };
  }

  function readCachedAppearance() {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(APPEARANCE_STORAGE_KEY);
        if (saved) return normalizeAppearance(JSON.parse(saved));
      }
    } catch (e) { /* ignore storage errors */ }
    return { themeMode: DEFAULT_APPEARANCE.themeMode, transparentBg: DEFAULT_APPEARANCE.transparentBg };
  }

  function writeCachedAppearance(cfg) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(cfg));
      }
    } catch (e) { /* ignore storage errors */ }
  }

  function parseRgbLuminance(colorStr) {
    const m = String(colorStr || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!m) return null;
    const a = m[4] === undefined ? 1 : Number(m[4]);
    if (a < 0.15) return null;
    return (0.2126 * Number(m[1]) + 0.7152 * Number(m[2]) + 0.0722 * Number(m[3])) / 255;
  }

  function detectHostTheme(overrideHost) {
    if (overrideHost === 'light' || overrideHost === 'dark') return overrideHost;
    // 1. 优先读取 DSH 官方主题服务快照（兼容浅色/深色/跟随系统与 Wallpaper Engine 等主题插件接管）
    try {
      const svc = getHostThemeService();
      const snap = svc && typeof svc.getTheme === 'function' ? svc.getTheme() : null;
      const scheme = snap && snap.active && snap.active.colorScheme;
      if (scheme === 'dark' || scheme === 'light') return scheme;
    } catch (e) { /* fallback to DOM */ }

    if (typeof document === 'undefined' || !document.documentElement) return 'dark';
    const docEl = document.documentElement;
    const body = document.body;

    // 2. DSH DOM 主题属性（官方 ThemePresenter + Wallpaper Engine 约定）
    if (body && typeof body.hasAttribute === 'function' && body.hasAttribute('data-ds-dark-theme')) return 'dark';
    const htmlTheme = typeof docEl.getAttribute === 'function' ? docEl.getAttribute('data-theme') : '';
    if (htmlTheme === 'dark' || htmlTheme === 'light') return htmlTheme;
    const themeSrc = typeof docEl.getAttribute === 'function' ? docEl.getAttribute('data-ds-theme-source') : '';
    if (themeSrc === 'dark' || themeSrc === 'light') return themeSrc;
    const weMode = body && typeof body.getAttribute === 'function' ? body.getAttribute('data-we-theme-mode') : '';
    if (weMode === 'dark' || weMode === 'light') return weMode;
    if (docEl.classList && docEl.classList.contains('dark')) return 'dark';
    if (body && body.classList && body.classList.contains('dark')) return 'dark';
    if (docEl.classList && docEl.classList.contains('light')) return 'light';
    if (body && body.classList && body.classList.contains('light')) return 'light';

    // 3. 若处于 DSH 宿主环境（存在 --dsw-alias-label-primary 等官方令牌）但无 data-ds-dark-theme，说明是 DSH 浅色模式
    try {
      if (typeof getComputedStyle === 'function' && body) {
        const dswLabel = getComputedStyle(body).getPropertyValue('--dsw-alias-label-primary').trim();
        if (dswLabel) return 'light';
        const bodyBgLum = parseRgbLuminance(getComputedStyle(body).backgroundColor);
        if (bodyBgLum != null) return bodyBgLum < 0.5 ? 'dark' : 'light';
      }
    } catch (e) { /* ignore */ }

    // 4. 独立浏览器环境兜底：跟随系统偏好
    try {
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        if (window.matchMedia('(prefers-color-scheme: light)').matches) return 'light';
      }
    } catch (e) { /* ignore */ }
    return 'dark';
  }

  function detectBeautifyActive() {
    try {
      const svc = getHostThemeService();
      const snap = svc && typeof svc.getTheme === 'function' ? svc.getTheme() : null;
      const activeId = snap && snap.active && typeof snap.active.id === 'string' ? snap.active.id : '';
      if (activeId && activeId !== 'light' && activeId !== 'dark' && activeId !== 'system') return true;
    } catch (e) { /* ignore */ }
    try {
      if (typeof document !== 'undefined' && document.body && typeof document.body.hasAttribute === 'function') {
        if (document.body.hasAttribute('data-we-wallpaper') || document.body.hasAttribute('data-we-glass-page')) return true;
      }
    } catch (e) { /* ignore */ }
    return false;
  }

  const APPEARANCE_STATE = {
    loaded: false,
    promise: null,
    config: readCachedAppearance(),
    listeners: new Set(),
    observerReady: false,
  };

  function notifyAppearance() {
    APPEARANCE_STATE.listeners.forEach((fn) => {
      try { fn(); } catch (e) { /* ignore listener errors */ }
    });
  }

  function getAppearanceConfig() {
    return Object.assign({}, APPEARANCE_STATE.config);
  }

  function setAppearanceConfig(raw) {
    const next = normalizeAppearance(raw);
    const changed = next.themeMode !== APPEARANCE_STATE.config.themeMode || next.transparentBg !== APPEARANCE_STATE.config.transparentBg;
    APPEARANCE_STATE.config = next;
    APPEARANCE_STATE.loaded = true;
    writeCachedAppearance(next);
    if (changed) notifyAppearance();
    return next;
  }

  function ensureAppearanceLoaded() {
    if (APPEARANCE_STATE.loaded) return Promise.resolve(APPEARANCE_STATE.config);
    if (APPEARANCE_STATE.promise) return APPEARANCE_STATE.promise;
    if (typeof fetch !== 'function') return Promise.resolve(APPEARANCE_STATE.config);
    APPEARANCE_STATE.promise = fetch('/course-studio/api/settings', { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((data) => {
        APPEARANCE_STATE.promise = null;
        if (depthState.auto == null && !depthState.pending) acceptDepth(data?.values);
        if (data && data.values && data.values.sideChatConfig) {
          setSideChatConfig(data.values.sideChatConfig);
        }
        if (data && data.values && data.values.appearanceConfig) {
          return setAppearanceConfig(data.values.appearanceConfig);
        }
        APPEARANCE_STATE.loaded = true;
        return APPEARANCE_STATE.config;
      })
      .catch(() => {
        APPEARANCE_STATE.promise = null;
        return APPEARANCE_STATE.config;
      });
    return APPEARANCE_STATE.promise;
  }

  function ensureHostThemeObserver() {
    if (APPEARANCE_STATE.observerReady) return;
    if (typeof document === 'undefined' || !document.documentElement) return;
    APPEARANCE_STATE.observerReady = true;
    try {
      if (typeof MutationObserver === 'function') {
        const obs = new MutationObserver(() => notifyAppearance());
        const opts = { attributes: true, attributeFilter: ['data-ds-dark-theme', 'data-theme', 'data-ds-theme-source', 'data-we-theme-mode', 'data-we-wallpaper', 'data-we-glass-page', 'class'] };
        obs.observe(document.documentElement, opts);
        if (document.body) obs.observe(document.body, opts);
      }
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        const mq = window.matchMedia('(prefers-color-scheme: dark)');
        if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', notifyAppearance);
      }
    } catch (e) { /* ignore observer setup errors */ }
  }

  function resolveAppearance(configOverride, hostThemeOverride) {
    const cfg = normalizeAppearance(configOverride || APPEARANCE_STATE.config);
    const hostTheme = detectHostTheme(hostThemeOverride);
    const resolvedTheme = cfg.themeMode === 'sync' ? hostTheme : cfg.themeMode;
    return {
      themeMode: cfg.themeMode,
      transparentBg: cfg.transparentBg,
      hostTheme,
      resolvedTheme,
      surface: cfg.transparentBg ? 'transparent' : 'solid',
      syncWithHost: cfg.themeMode === 'sync',
      beautifyActive: detectBeautifyActive(),
    };
  }

  function useAppearance(configOverride, hostThemeOverride) {
    const [, setTick] = useState(0);
    useEffect(() => {
      ensureHostThemeObserver();
      if (!configOverride) ensureAppearanceLoaded();
      const onChange = () => setTick((n) => n + 1);
      APPEARANCE_STATE.listeners.add(onChange);
      return () => { APPEARANCE_STATE.listeners.delete(onChange); };
    }, [Boolean(configOverride)]);
    return resolveAppearance(configOverride, hostThemeOverride);
  }

  // ==================== 学习模式原生「伴读」侧边对话控制 ====================
  const SIDE_CHAT_STORAGE_KEY = 'dsh-course-studio:side-chat-cfg';
  const COMPANION_TITLE = '伴读';
  const COMPANION_GREETING = '嗨~我是你的伴读，有什么问题可以随时在这询问我哦~';
  const COMPANION_PERSONAS = [
    {
      id: 'follow',
      name: '跟随主对话导师',
      tagline: '与主对话保持同一位导师的性格与风格',
      description: '默认档：伴读与主对话共享同一位导师性格与细调风格，不额外增加角色提示词。',
      greeting: COMPANION_GREETING,
    },
    {
      id: 'senior',
      name: '温柔学姐/学长',
      tagline: '把抽象讲义翻成大白话，耐心兜底不催促',
      description: '适合主讲偏严谨学术时互补：先稳住卡壳情绪，再用温和亲切的口语拆解定义和公式。',
      greeting: '嗨~刚才老师讲得太快的话随时喊我，咱们慢慢把卡壳的地方拆开看~',
    },
    {
      id: 'deskmate',
      name: '学霸同桌',
      tagline: '直觉神比喻 + 轻松吐槽，两句话抓本质',
      description: '像坐在旁边给你划重点的同桌：语言轻松接地气、善用生活神比喻，把长句压成一眼秒懂的本质。',
      greeting: '嘿，哪段看迷糊了？指给我看，我用大白话给你两句讲透~',
    },
    {
      id: 'sharp_ta',
      name: '犀利硬核助教',
      tagline: '一针见血戳破误区，拒绝糊弄，专治似懂非懂',
      description: '不客套不灌鸡汤，直指概念混淆的根源，讲清后用一句极短反问确认真懂。',
      greeting: '卡哪了直接说，别绕弯子——我帮你把没想透的那个点揪出来。',
    },
    {
      id: 'tldr',
      name: '极简速查助手',
      tagline: '零寒暄、直给核心结论、对比和记忆口诀',
      description: '最省时间也最省 Token：删掉客套铺垫，直给一句核心结论、关键区分与易错点。',
      greeting: '伴读已就绪。直接发卡壳的术语、公式或片段，我只给核心结论。',
    },
    {
      id: 'socratic_pal',
      name: '启发讨论搭子',
      tagline: '先抛小问题带你推出来，不直接剧透答案',
      description: '顺着你当前的理解抛一个短反例或二选一问题，帮你自己转过弯来再简短收尾。',
      greeting: '嗨~卡住的地方先别急着背答案，跟我说说你现在是怎么理解的？',
    },
    {
      id: 'exam_ta',
      name: '应试避坑助教',
      tagline: '专盯高频考点、辨析陷阱与拿分关键词',
      description: '围绕当前讲义直接提炼「考不考、怎么出题、最容易掉哪个坑、大题踩分词」。',
      greeting: '嗨~哪里拿不准随时问我，我直接告诉你考试怎么考、坑在哪！',
    },
  ];
  const COMPANION_PERSONA_IDS = new Set([...COMPANION_PERSONAS.map((p) => p.id), 'custom']);
  const OFFICIAL_SIDECHAT_PREFIX = 'dsh-resource://sidechat/session/';
  const FALLBACK_COMPANION_PREFIX = 'dsh-resource://course-companion/session/';
  const FALLBACK_COMPANION_TAB_ID = 'dsh-course-studio/companion';
  const FALLBACK_COMPANION_KIND = 'course-companion';
  const SIDE_CHAT_DEFAULTS = {
    enabled: true,
    contextBudget: 'balanced',
    reasoningMode: 'auto',
    allowVisualTools: true,
    maxHistoryTurns: 6,
    onboardingSeen: false,
    personaId: 'follow',
    customPersonaName: '',
    customPersonaPrompt: '',
    customGreeting: '',
  };

  function resolveCompanionGreeting(cfg) {
    const c = cfg && typeof cfg === 'object' ? cfg : SIDE_CHAT_DEFAULTS;
    if (c.personaId === 'custom' && c.customPersonaPrompt?.trim()) {
      const custom = typeof c.customGreeting === 'string' ? c.customGreeting.trim() : '';
      return custom || COMPANION_GREETING;
    }
    const found = COMPANION_PERSONAS.find((p) => p.id === c.personaId);
    return (found && found.greeting) || COMPANION_GREETING;
  }

  function normalizeSideChatConfig(raw) {
    const srcCfg = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const budget = srcCfg.contextBudget === 'economy' || srcCfg.contextBudget === 'balanced' || srcCfg.contextBudget === 'detailed'
      ? srcCfg.contextBudget : SIDE_CHAT_DEFAULTS.contextBudget;
    const reasoning = srcCfg.reasoningMode === 'auto' || srcCfg.reasoningMode === 'low' || srcCfg.reasoningMode === 'medium' || srcCfg.reasoningMode === 'follow'
      ? srcCfg.reasoningMode : SIDE_CHAT_DEFAULTS.reasoningMode;
    const turns = Number.isFinite(Number(srcCfg.maxHistoryTurns))
      ? Math.max(2, Math.min(12, Math.round(Number(srcCfg.maxHistoryTurns))))
      : SIDE_CHAT_DEFAULTS.maxHistoryTurns;
    const personaId = typeof srcCfg.personaId === 'string' && COMPANION_PERSONA_IDS.has(srcCfg.personaId)
      ? srcCfg.personaId : SIDE_CHAT_DEFAULTS.personaId;
    return {
      enabled: typeof srcCfg.enabled === 'boolean' ? srcCfg.enabled : SIDE_CHAT_DEFAULTS.enabled,
      contextBudget: budget,
      reasoningMode: reasoning,
      allowVisualTools: typeof srcCfg.allowVisualTools === 'boolean' ? srcCfg.allowVisualTools : SIDE_CHAT_DEFAULTS.allowVisualTools,
      maxHistoryTurns: turns,
      onboardingSeen: typeof srcCfg.onboardingSeen === 'boolean' ? srcCfg.onboardingSeen : SIDE_CHAT_DEFAULTS.onboardingSeen,
      personaId,
      customPersonaName: typeof srcCfg.customPersonaName === 'string' ? srcCfg.customPersonaName.trim().slice(0, 32) : '',
      customPersonaPrompt: typeof srcCfg.customPersonaPrompt === 'string' ? srcCfg.customPersonaPrompt.trim().slice(0, 1200) : '',
      customGreeting: typeof srcCfg.customGreeting === 'string' ? srcCfg.customGreeting.trim().slice(0, 160) : '',
    };
  }

  function readCachedSideChatConfig() {
    try {
      if (typeof localStorage !== 'undefined') {
        const saved = localStorage.getItem(SIDE_CHAT_STORAGE_KEY);
        if (saved) return normalizeSideChatConfig(JSON.parse(saved));
      }
    } catch (e) { /* ignore storage errors */ }
    return Object.assign({}, SIDE_CHAT_DEFAULTS);
  }

  function writeCachedSideChatConfig(cfg) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(SIDE_CHAT_STORAGE_KEY, JSON.stringify(cfg));
      }
    } catch (e) { /* ignore storage errors */ }
  }

  const SIDE_CHAT_STATE = {
    config: readCachedSideChatConfig(),
    listeners: new Set(),
    officialRemoteFork: null,
    fallbackTabReady: false,
    autoOpenedMain: new Set(),
    inFlightMain: new Map(),
    companionIds: new Map(),
    ready: false,
  };

  function notifySideChatConfig() {
    SIDE_CHAT_STATE.listeners.forEach((fn) => {
      try { fn(); } catch (e) { /* ignore */ }
    });
  }

  function getSideChatConfig() {
    return Object.assign({}, SIDE_CHAT_STATE.config);
  }

  function setSideChatConfig(raw) {
    SIDE_CHAT_STATE.ready = true;
    const next = normalizeSideChatConfig(raw);
    const prev = SIDE_CHAT_STATE.config;
    const changed = JSON.stringify(next) !== JSON.stringify(prev);
    SIDE_CHAT_STATE.config = next;
    writeCachedSideChatConfig(next);
    if (changed) notifySideChatConfig();
    return next;
  }

  function useSideChatConfig(override) {
    const [, setTick] = useState(0);
    useEffect(() => {
      if (!override) ensureAppearanceLoaded();
      const onChange = () => setTick((n) => n + 1);
      SIDE_CHAT_STATE.listeners.add(onChange);
      return () => { SIDE_CHAT_STATE.listeners.delete(onChange); };
    }, [Boolean(override)]);
    return override ? normalizeSideChatConfig(override) : getSideChatConfig();
  }

  function getPresetOfSession(list, sessionId, presetHint) {
    if (typeof presetHint === 'string' && presetHint) return presetHint;
    if (!list || !sessionId) return undefined;
    const row = list.byId && list.byId[sessionId];
    const fromRow = row && row.projectionValues && row.projectionValues.agentPreset;
    if (fromRow) return fromRow;
    const fromProj = list.projectionsBySession && list.projectionsBySession[sessionId]
      && list.projectionsBySession[sessionId].values && list.projectionsBySession[sessionId].values.agentPreset;
    return fromProj;
  }

  function isLearningMainSession(list, sessionId, presetHint) {
    if (!sessionId) return false;
    const preset = getPresetOfSession(list, sessionId, presetHint);
    if (preset !== 'image-enhancement') return false;
    const row = list && list.byId && list.byId[sessionId];
    if (row && (row.origin === 'side' || row.origin === 'subagent')) return false;
    return true;
  }

  function rememberCompanion(main, child) {
    SIDE_CHAT_STATE.companionIds.set(main, child);
    try { localStorage.setItem('dsh-course-studio:companion:' + main, child); } catch { /* session only */ }
  }

  function findExistingCompanionChild(list, mainSessionId) {
    if (!list || !mainSessionId) return null;
    let saved = SIDE_CHAT_STATE.companionIds.get(mainSessionId);
    if (!saved) {
      try { saved = localStorage.getItem('dsh-course-studio:companion:' + mainSessionId); } catch { /* optional */ }
    }
    const children = Object.values(list.byId || {}).filter(row =>
      row?.id && row.origin === 'side' && row.parentId === mainSessionId);
    // Older versions only identified a companion by its title. Never adopt an arbitrary side chat.
    const legacy = children.filter(row => String(row.displayTitle || '').trim() === COMPANION_TITLE);
    return children.find(row => row.id === saved) || (legacy.length === 1 ? legacy[0] : null);
  }

  function hasOfficialSidechatTab(ctx) {
    try {
      const tabs = ctx && typeof ctx.get === 'function' ? ctx.get('sidebarRightTabs') : (ctx && ctx.sidebarRightTabs);
      return Boolean(tabs && typeof tabs.get === 'function' && tabs.get('sidechat'));
    } catch (e) { return false; }
  }

  function companionResourceAddress(ctx, childId) {
    const prefix = hasOfficialSidechatTab(ctx) ? OFFICIAL_SIDECHAT_PREFIX : FALLBACK_COMPANION_PREFIX;
    return prefix + encodeURIComponent(childId);
  }

  function parseFallbackCompanionAddress(address) {
    if (typeof address !== 'string' || !address.startsWith(FALLBACK_COMPANION_PREFIX)) return undefined;
    const encoded = address.slice(FALLBACK_COMPANION_PREFIX.length);
    if (!encoded || /[/?#]/.test(encoded)) return undefined;
    try { return decodeURIComponent(encoded); } catch (e) { return undefined; }
  }

  function isForkUnavailableError(error) {
    if (!error) return false;
    const code = (error.rpcError && error.rpcError.code) || error.code || '';
    if (code === 'session/fork-unavailable') return true;
    return /fork-unavailable|no completed turn|没有已结束的轮次/i.test(String(error.message || error));
  }

  async function renameCompanionSession(ctx, childId) {
    if (!childId) return;
    const tryClientRename = async () => {
      try {
        const sessions = ctx && typeof ctx.get === 'function' ? ctx.get('sessions') : (ctx && ctx.sessions);
        const binding = sessions && typeof sessions.binding === 'function' ? sessions.binding(childId) : null;
        if (binding && binding.session && typeof binding.session.rename === 'function') {
          await binding.session.rename(COMPANION_TITLE);
          return true;
        }
      } catch (e) { /* retry or fallback to host */ }
      return false;
    };
    const ok = await tryClientRename();
    if (!ok && typeof fetch === 'function') {
      fetch('/course-studio/api/side-chat/rename', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: childId, title: COMPANION_TITLE }),
      }).catch(() => {});
    }
    if (!ok && typeof setTimeout === 'function') {
      setTimeout(() => { tryClientRename(); }, 260);
    }
  }

  async function forkNativeCompanion(ctx, mainSessionId) {
    const remoteFork = SIDE_CHAT_STATE.officialRemoteFork;
    if (typeof remoteFork === 'function') {
      const res = await remoteFork(mainSessionId);
      if (res && res.ok && res.value && res.value.sessionId) {
        return { childId: res.value.sessionId };
      }
      const errCode = res && res.error && res.error.code;
      const partialId = res && res.error && res.error.details && res.error.details.sessionId;
      if (errCode === 'session/workspace-attach-failed' && partialId) {
        return { childId: partialId };
      }
      if (errCode === 'session/fork-unavailable') return { unavailable: true };
      throw Object.assign(new Error(errCode || 'sidechat/fork failed'), { code: errCode });
    }

    const sessions = ctx && typeof ctx.get === 'function' ? ctx.get('sessions') : (ctx && ctx.sessions);
    if (!sessions || typeof sessions.fork !== 'function') return { unavailable: true };
    let childId;
    try {
      const returned = await sessions.fork({
        sessionId: mainSessionId,
        origin: 'side',
        increaseTitle: false,
        onCreated: (id) => { childId = id; },
      });
      if (!childId && typeof returned === 'string' && returned) childId = returned;
    } catch (error) {
      if (!childId) {
        if (isForkUnavailableError(error)) return { unavailable: true };
        throw error;
      }
    }
    return childId ? { childId } : { unavailable: true };
  }

  async function ensureCompanionOpen(mainSessionId, opts) {
    const options = opts && typeof opts === 'object' ? opts : {};
    const ctx = options.ctx || hostCtx;
    if (!ctx || !mainSessionId) return { ok: false, reason: 'no-context' };
    if (!options.force) {
      if (!SIDE_CHAT_STATE.ready && typeof fetch === 'function') {
        await ensureAppearanceLoaded();
        if (!SIDE_CHAT_STATE.ready) return { ok: false, reason: 'settings-unavailable' };
      }
      if (!getSideChatConfig().enabled) return { ok: false, reason: 'disabled' };
    }

    const sessions = typeof ctx.get === 'function' ? ctx.get('sessions') : ctx.sessions;
    const right = typeof ctx.get === 'function' ? ctx.get('sidebarRight') : ctx.sidebarRight;
    if (!right || typeof right.openResourceIn !== 'function') return { ok: false, reason: 'no-sidebar' };

    const list = sessions && sessions.list && typeof sessions.list.getSnapshot === 'function'
      ? sessions.list.getSnapshot() : { byId: {} };
    if (!isLearningMainSession(list, mainSessionId, options.preset)) {
      return { ok: false, reason: 'not-learning-mode' };
    }
    const pending = SIDE_CHAT_STATE.inFlightMain.get(mainSessionId);
    if (pending) return pending;
    if (!options.force && SIDE_CHAT_STATE.autoOpenedMain.has(mainSessionId)) {
      return { ok: false, reason: 'already-handled' };
    }

    const task = Promise.resolve().then(async () => {
      const existing = findExistingCompanionChild(list, mainSessionId);
      const childId = existing?.id || (await forkNativeCompanion(ctx, mainSessionId))?.childId;
      if (!childId) return { ok: false, reason: 'fork-unavailable' };
      rememberCompanion(mainSessionId, childId);
      if (!existing) await renameCompanionSession(ctx, childId);
      const address = companionResourceAddress(ctx, childId);
      const tabs = right.openTabs?.getSnapshot?.() || [];
      const alreadyOpen = tabs.some(tab => tab?.sessionId === mainSessionId &&
        (tab.address === address || tab.resource?.address === address));
      if (options.force || !alreadyOpen) await right.openResourceIn(mainSessionId, address);
      SIDE_CHAT_STATE.autoOpenedMain.add(mainSessionId);
      return { ok: true, reused: Boolean(existing), childId, alreadyOpen };
    }).catch(error => ({ ok: false, reason: 'error', error: String(error?.message || error) }));
    SIDE_CHAT_STATE.inFlightMain.set(mainSessionId, task);
    try { return await task; }
    finally {
      if (SIDE_CHAT_STATE.inFlightMain.get(mainSessionId) === task) SIDE_CHAT_STATE.inFlightMain.delete(mainSessionId);
    }
  }

  function resetCompanionAutoState() {
    SIDE_CHAT_STATE.autoOpenedMain.clear();
    SIDE_CHAT_STATE.inFlightMain.clear();
    SIDE_CHAT_STATE.companionIds.clear();
  }
  const SCENE = [
    { label: '高光', input: 245 },
    { label: '亮部', input: 190 },
    { label: '中调', input: 110 },
    { label: '暗部', input: 28 },
    { label: '深影', input: 6 },
  ];
  const TYPE_LABEL = { single: '单选', multiple: '多选', multi: '多选', number: '计算', numeric: '计算', text: '填空 / 简答', blank: '填空 / 简答', fill: '填空 / 简答' };

  // KaTeX 由 build-client.mjs 打进 client.js；源码直跑（单测）时优雅回退成等宽文本。
  function cleanMathSource(raw) {
    let s = String(raw == null ? '' : raw).trim().replace(/\r\n/g, '\n');
    if (s.length >= 4 && s.startsWith('$$') && s.endsWith('$$')) s = s.slice(2, -2).trim();
    else if (s.length >= 4 && s.startsWith('\\[') && s.endsWith('\\]')) s = s.slice(2, -2).trim();
    else if (s.length >= 4 && s.startsWith('\\(') && s.endsWith('\\)')) s = s.slice(2, -2).trim();
    return s;
  }
  // 公式硬规范：不靠提示词自觉，KaTeX 前的每个公式都过同一条规范化 + 检验通道。
  const MATH_DESCRIPTIVE_SUBSCRIPTS = new Set([
    'max', 'min', 'stop', 'sat', 'rms', 'eff', 'in', 'out', 'total', 'avg', 'mean', 'std',
    'target', 'threshold', 'sign', 'noise', 'floor', 'ceil', 'peak', 'low', 'high', 'black',
    'white', 'gain', 'bias', 'offset', 'signal', 'background', 'foreground', 'red', 'green',
    'blue', 'luma', 'old', 'new', 'cut', 'clip', 'cliplow', 'cliphigh',
  ]);
  const MATH_WORD_OPERATORS = ['max', 'min', 'log', 'ln', 'exp', 'lim', 'sin', 'cos', 'tan'];
  const MATH_UNICODE_TEX = {
    '×': '\\times ', '÷': '\\div ', '·': '\\cdot ', '≈': '\\approx ', '≠': '\\neq ',
    '≤': '\\le ', '≥': '\\ge ', '→': '\\to ', '←': '\\leftarrow ', '∞': '\\infty ',
    '−': '-', '∶': ':', '±': '\\pm ', '∓': '\\mp ', '∝': '\\propto ',
  };
  const MATH_SUPERSCRIPTS = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', '⁼': '=', 'ⁿ': 'n' };
  const MATH_SUBSCRIPTS_UNICODE = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '₊': '+', '₋': '-', '₌': '=', 'ₙ': 'n' };
  function canonicalMathSubscript(value) {
    const text = String(value == null ? '' : value).trim();
    if (!text) return text;
    const wrapped = /^\\(?:text|textrm|mathrm|operatorname|mbox)\s*\{([^{}]*)\}$/.exec(text);
    if (wrapped) {
      const word = wrapped[1].trim();
      if (word === 'max' || word === 'min') return '\\' + word;
      if (/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/.test(word)) return '\\mathrm{' + word + '}';
      return '\\text{' + word + '}';
    }
    if (text === 'max' || text === 'min') return '\\' + text;
    if (MATH_DESCRIPTIVE_SUBSCRIPTS.has(text.toLowerCase())) return '\\mathrm{' + text + '}';
    return text;
  }
  function maskMathTextGroups(tex) {
    const saved = [];
    const masked = String(tex).replace(/\\(?:text|textrm|mathrm|mathbf|operatorname|mbox|textbf|textit)\s*\{[^{}]*\}/g, group => {
      saved.push(group);
      return '\u0001' + (saved.length - 1) + '\u0001';
    });
    return { masked, restore: value => String(value).replace(/\u0001(\d+)\u0001/g, (_, i) => saved[Number(i)]) };
  }
  function normalizeMathSource(raw) {
    let s = cleanMathSource(raw);
    if (!s) return s;
    // 单字母量的下标：D_stop → D_{\mathrm{stop}}，D_{max} → D_{\max}；L_{\max} 保持不变。
    s = s.replace(/([A-Za-z\u0391-\u03c9])\s*_\s*\{\s*(\\(?:text|textrm|mathrm|operatorname|mbox)\s*\{[^{}]*\})\s*\}/g,
      (whole, base, wrapped) => base + '_{' + canonicalMathSubscript(wrapped) + '}');
    s = s.replace(/(?<![\\A-Za-z0-9_])([A-Za-z\u0391-\u03c9])\s*_\s*(?:\{([^{}\n]+)\}|([A-Za-z0-9]+))/g,
      (whole, base, braced, plain) => base + '_{' + canonicalMathSubscript(braced !== undefined ? braced : plain) + '}');
    // x^2 / 10^{5} 统一带上花括号。
    s = s.replace(/(?<![\\A-Za-z0-9_])((?:\d+(?:\.\d+)?)|[A-Za-z\u0391-\u03c9])\s*\^\s*(?:\{([^{}\n]+)\}|([A-Za-z0-9]+))/g,
      (whole, base, braced, plain) => base + '^{' + (braced !== undefined ? braced.trim() : plain) + '}');
    const mask = maskMathTextGroups(s);
    let m = mask.masked;
    for (const word of MATH_WORD_OPERATORS) {
      m = m.replace(new RegExp('(?<![\\\\A-Za-z0-9])' + word + '(?![A-Za-z])', 'g'), '\\' + word);
    }
    m = m.replace(/\\(log)_(\d+)/g, '\\$1_{$2}');
    m = m.replace(/\\(?:dfrac|tfrac)(?![A-Za-z])/g, '\\frac');
    m = m.replace(/[×÷·≈≠≤≥→←∞−∶±∓∝]/g, ch => MATH_UNICODE_TEX[ch]);
    m = m.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼ⁿ]+/g, seq => '^{' + Array.from(seq).map(ch => MATH_SUPERSCRIPTS[ch]).join('') + '}');
    m = m.replace(/[₀₁₂₃₄₅₆₇₈₉₊₋₌ₙ]+/g, seq => '_{' + Array.from(seq).map(ch => MATH_SUBSCRIPTS_UNICODE[ch]).join('') + '}');
    m = m.replace(/(?<!\\)\*/g, '\\cdot ');
    const script = '(?:_(?:\\{[^{}]*\\}|[A-Za-z0-9])|\\^(?:\\{[^{}]*\\}|[A-Za-z0-9]))*';
    const atom = '(?:(?:\\d+(?:\\.\\d+)?|[A-Za-z]|\\\\[A-Za-z]+)(?:' + script + ')?|\\([^()]*\\)(?:' + script + ')?)';
    const slashFraction = new RegExp('(' + atom + ')\\s*\\/\\s*(' + atom + ')', 'g');
    for (let pass = 0; pass < 12; pass++) {
      const next = m.replace(slashFraction, (whole, left, right) => '\\frac{' + left + '}{' + right + '}');
      if (next === m) break;
      m = next;
    }
    const simpleArg = '(?:\\d+(?:\\.\\d+)?|[A-Za-z](?:_(?:\\{[^{}]*\\}|[A-Za-z0-9]))*)';
    const logWithBase = new RegExp('\\\\log_\\{([^{}]+)\\}\\s*(' + simpleArg + ')(?![A-Za-z0-9_{])', 'g');
    m = m.replace(logWithBase, (whole, base, arg) => '\\log_{' + base + '}(' + arg + ')');
    const logPlain = new RegExp('\\\\(log|ln|exp)\\s+(' + simpleArg + ')(?![A-Za-z0-9_{])', 'g');
    m = m.replace(logPlain, (whole, fn, arg) => '\\' + fn + '(' + arg + ')');
    return mask.restore(m);
  }
  function auditMathStyle(raw) {
    const normalized = normalizeMathSource(raw);
    if (/_\s*\{\s*\\text\s*\{/.test(normalized)) return ['数学下标里的说明词请使用 \\mathrm{...}，不要用 \\text{...}'];
    const masked = maskMathTextGroups(normalized).masked;
    const issues = [];
    if (/(?<!\\)\//.test(masked)) issues.push('分数请使用 \\frac{分子}{分母}，不要用斜杠');
    if (/(?<![\\A-Za-z])(?:max|min|log|ln|exp|lim|sin|cos|tan)(?![A-Za-z])/.test(masked)) issues.push('数学函数/算子名请使用反斜杠形式');
    if (/_\s*[A-Za-z]{2,}/.test(masked)) issues.push('多字母下标请写成 _{...} 并使用正体');
    const plainSub = /_\s*\{([^{}]*)\}/g;
    let sm;
    while ((sm = plainSub.exec(masked))) {
      if (MATH_DESCRIPTIVE_SUBSCRIPTS.has(sm[1].trim().toLowerCase())) { issues.push('描述性下标请使用 \\mathrm{...} 或 \\max / \\min'); break; }
    }
    if (/\\(?:dfrac|tfrac)(?![A-Za-z])/.test(masked)) issues.push('分数请统一使用 \\frac');
    if (/\\(?:log|ln|exp)(?:_\{[^{}]+\})?\s*(?!\()(?=[A-Za-z0-9])/.test(masked)) issues.push('对数/指数函数的参数请加括号');
    if (/(?<!\\)\*/.test(masked)) issues.push('乘号请使用 \\times 或 \\cdot，不要用 *');
    if (/[×÷·≈≠≤≥→←∞−∶±∓∝⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼ⁿ₀₁₂₃₄₅₆₇₈₉₊₋₌ₙ]/.test(masked)) issues.push('数学符号/上下标请使用规范的 LaTeX 命令');
    const braces = masked.replace(/\\[{}]/g, '');
    if ((braces.match(/{/g) || []).length !== (braces.match(/}/g) || []).length) issues.push('花括号不成对');
    return Array.from(new Set(issues));
  }
  function mathDisplayLines(raw) {
    const s = cleanMathSource(raw);
    if (!s) return [];
    if (!/\n/.test(s) || /\\(?:begin|end)\{/.test(s) || /\\begin\{/.test(s)) return [s];
    return s.split(/\n+/).map(line => line.trim()).filter(Boolean);
  }
  function renderKatexHtml(source, display) {
    if (typeof KATEX === 'undefined' || !KATEX || typeof KATEX.renderToString !== 'function') return null;
    try {
      return KATEX.renderToString(normalizeMathSource(source), {
        displayMode: Boolean(display), throwOnError: false, strict: 'ignore', trust: false,
        output: 'html', errorColor: '#e29a9f', maxExpand: 1200,
      });
    } catch (error) { return null; }
  }
  function MathView(props) {
    const display = Boolean(props.display);
    const source = normalizeMathSource(props.source);
    const issues = auditMathStyle(source);
    const html = renderKatexHtml(source, display);
    const fallback = source.replace(/\\(?:text|mathrm|mathbf|operatorname)\{([^{}]*)\}/g, '$1').replace(/\\[,;:!]/g, ' ');
    if (html) {
      return h(display ? 'div' : 'span', {
        className: (display ? 'csl-math-display' : 'csl-math-inline'),
        'data-math-style': issues.length ? 'needs-review' : 'canonical',
        title: issues.length ? '公式规范校验：' + issues.join('；') : undefined,
        dangerouslySetInnerHTML: { __html: html },
      });
    }
    return h(display ? 'div' : 'span', {
      className: (display ? 'csl-math-display csl-step-math-fallback' : 'csl-math-inline csl-math-fallback'),
      title: '公式渲染器尚未载入',
    }, fallback || source);
  }
  function MathBlock(props) {
    const lines = mathDisplayLines(props.source);
    if (!lines.length) return null;
    return h('div', { className: props.className || '' }, lines.map((line, i) => h(MathView, { key: i, source: line, display: true })));
  }
  // 普通正文里漏写 $ 的 D_stop / L_min / m^2 / 255∶1 也在这里自动排版，
  // 不把下划线、脱字符或 Unicode 比例冒号裸露给读者。
  function renderPlainNotation(text, keyPrefix) {
    const input = String(text == null ? '' : text);
    const re = /(?<![A-Za-z0-9_])([A-Za-z\u0391-\u03c9])\s*_\s*(?:\{((?:\\[A-Za-z]+\s*\{[^{}]*\}|[^{}\n])+)\}|([A-Za-z0-9]+))|(?<![\\A-Za-z0-9_])((?:\d+(?:\.\d+)?)|[A-Za-z\u0391-\u03c9])\s*\^\s*(?:\{([^{}\n]+)\}|([A-Za-z0-9]+))|(\d+(?:\.\d+)?)\s*∶\s*(\d+(?:\.\d+)?)|(?<![A-Za-z])\\?(log|ln|exp)(?:_(\{[^{}\n]+\}|[0-9]+))?\s+([0-9]+(?:\.[0-9]+)?|[A-Za-z])/g;
    if (!re.test(input)) return [input];
    re.lastIndex = 0;
    const out = [];
    let last = 0, match, n = 0;
    while ((match = re.exec(input))) {
      if (match.index > last) out.push(input.slice(last, match.index));
      let tex = '';
      if (match[1] !== undefined) {
        const inner = canonicalMathSubscript(match[2] !== undefined ? match[2] : match[3]);
        tex = match[1] + '_{' + inner + '}';
      } else if (match[4] !== undefined) {
        tex = match[4] + '^{' + (match[5] !== undefined ? match[5].trim() : match[6]) + '}';
      } else if (match[9] !== undefined) {
        const base = match[10] !== undefined ? '_{' + match[10].replace(/^\{|\}$/g, '').trim() + '}' : '';
        tex = '\\' + match[9] + base + '(' + match[11] + ')';
      } else {
        tex = match[7] + ':' + match[8];
      }
      out.push(h(MathView, { key: (keyPrefix || 'plain') + '-m' + (n++), source: normalizeMathSource(tex), display: false }));
      last = re.lastIndex;
    }
    if (last < input.length) out.push(input.slice(last));
    return out;
  }
  // 只识别四种记号：$...$ 行内公式、<blue>定义</blue>、<red>关键术语</red>、==高亮==。
  // 它们都可以出现在正文、步骤、结论、图注和测验题里；HTML 一律经 React 转义。
  function renderRich(source, keyPrefix) {
    const text = String(source == null ? '' : source);
    const prefix = keyPrefix || 'rich';
    const re = /\$([^$\n]+?)\$|\\\(([\s\S]*?)\\\)|<blue>([\s\S]*?)<\/blue>|<red>([\s\S]*?)<\/red>|==([\s\S]*?)==/gi;
    const out = [];
    let last = 0, match, n = 0;
    while ((match = re.exec(text))) {
      if (match.index > last) out.push(...renderPlainNotation(text.slice(last, match.index), prefix + '-p' + (n++)));
      if (match[1] !== undefined || match[2] !== undefined) {
        const math = match[1] !== undefined ? match[1] : match[2];
        out.push(h(MathView, { key: prefix + '-m' + (n++), source: math, display: false }));
      } else if (match[3] !== undefined) {
        out.push(h('span', { key: prefix + '-b' + (n++), className: 'csl-sem-blue' }, renderRich(match[3], prefix + '-b' + n)));
      } else if (match[4] !== undefined) {
        out.push(h('span', { key: prefix + '-r' + (n++), className: 'csl-sem-red' }, renderRich(match[4], prefix + '-r' + n)));
      } else {
        out.push(h('mark', { key: prefix + '-h' + (n++), className: 'csl-hl' }, renderRich(match[5], prefix + '-h' + n)));
      }
      last = re.lastIndex;
    }
    if (last < text.length) out.push(...renderPlainNotation(text.slice(last), prefix + '-p' + (n++)));
    return out;
  }
  // 图例符号优先走原生数学/上下标排版：绝不把 D_stop 或 D_{stop} 原样显示成下划线。
  // 模型写 $D_{\mathrm{stop}}$、D_{\mathrm{stop}} 时交给 KaTeX；兼容旧稿里的 D_stop，
  // 转成真正的 HTML <sub>，不把下划线当成可见字符。
  function renderSymbol(raw, keyPrefix) {
    const symbol = String(raw == null ? '' : raw).trim();
    const prefix = keyPrefix || 'symbol';
    if (!symbol) return [];
    if (/\$[^$\n]+\$|\\\([\s\S]*?\\\)/.test(symbol)) return renderRich(symbol, prefix);
    if (/\\[a-zA-Z]+/.test(symbol)) return [h(MathView, { key: prefix + '-m', source: symbol, display: false })];
    const re = /([A-Za-z]+)_(?:\{([^{}]+)\}|([A-Za-z0-9]+))/g;
    const out = [];
    let last = 0, match, n = 0;
    while ((match = re.exec(symbol))) {
      if (match.index > last) out.push(symbol.slice(last, match.index));
      out.push(match[1]);
      out.push(h('sub', { key: prefix + '-sub' + n++ }, match[2] !== undefined ? match[2] : match[3]));
      last = re.lastIndex;
    }
    if (last < symbol.length) out.push(symbol.slice(last));
    return out.length ? out : [symbol];
  }
  function normalizeFigure(value) {
    if (!value) return null;
    if (typeof value === 'string') {
      const ref = value.trim();
      return ref ? { ref, caption: '', alt: '' } : null;
    }
    if (typeof value !== 'object' || Array.isArray(value)) return null;
    const ref = String(value.ref || value.file || value.path || value.src || value.url || '').trim().replace(/\\/g, '/');
    if (!ref) return null;
    return {
      ref,
      caption: String(value.caption || value.note || '').trim(),
      alt: String(value.alt || '').trim(),
    };
  }
  function figureSrc(ref) {
    let raw = String(ref || '').trim().replace(/\\/g, '/');
    if (!raw || /^https?:\/\//i.test(raw) || raw.startsWith('//')) return '';
    if (raw.startsWith('/course-studio/api/content/')) return raw;
    raw = raw.replace(/^\/+/, '').replace(/^content\//, '');
    return '/course-studio/api/content/' + raw.split('/').map(encodeURIComponent).join('/');
  }
  function Figure(props) {
    const fig = props.figure;
    if (!fig || !fig.ref) return null;
    const src = figureSrc(fig.ref);
    if (!src) return null;
    // Read captions as plain-spoken math for screen readers instead of exposing TeX source.
    const plainMath = tex => String(tex || '')
      .replace(/\\frac(?![A-Za-z])/g, ' 除以 ')
      .replace(/\\sqrt(?![A-Za-z])/g, ' 根号 ')
      .replace(/\\(?:cdot|times)\b/g, ' × ')
      .replace(/\\(?:le|leq)\b/g, ' ≤ ')
      .replace(/\\(?:ge|geq)\b/g, ' ≥ ')
      .replace(/\\[,;!]/g, ' ')
      .replace(/\\[A-Za-z]+\s*/g, m => (/^\\(?:min|max|log|ln|exp|lim)/.test(m) ? m.slice(1) : ' '))
      .replace(/_\{([^{}]*)\}/g, ' 下标 $1 ')
      .replace(/_([A-Za-z0-9])/g, ' 下标 $1 ')
      .replace(/\^\{([^{}]*)\}/g, ' 上标 $1 ')
      .replace(/\^([A-Za-z0-9])/g, ' 上标 $1 ')
      .replace(/[{}]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const plainCaption = String(fig.caption || '').replace(/<[^>]+>/g, '').replace(/\$([^$]+)\$/g, (_, tex) => ' ' + plainMath(tex) + ' ').replace(/\s+/g, ' ').trim();
    return h('figure', { className: 'csl-figure', 'data-figure-ref': fig.ref },
      h('img', { src, alt: fig.alt || plainCaption || '课程配图', loading: 'lazy', decoding: 'async' }),
      fig.caption ? h('figcaption', null, renderRich(fig.caption, 'figcap')) : null);
  }

  function Icon(props) {
    const size = props.size || 18;
    const shapes = {
      spark: [['path', { d: 'M12 2.5l2.4 6.6 6.6 2.4-6.6 2.4L12 21.5l-2.4-7.6L3 11.5l6.6-2.4z' }]],
      bulb: [['path', { d: 'M9 18h6M10 21h4M8.7 14.7a6 6 0 116.6 0c-.8.7-1.3 1.3-1.3 2.3h-4c0-1-.5-1.6-1.3-2.3z' }]],
      eye: [['path', { d: 'M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z' }], ['circle', { cx: 12, cy: 12, r: 2.8 }]],
      alert: [['path', { d: 'M12 3.5l9 16H3z M12 9v5' }], ['circle', { cx: 12, cy: 17, r: .7, fill: 'currentColor', stroke: 'none' }]],
      wave: [['path', { d: 'M2 15c2-7 4-7 6 0s4 7 6 0 4-7 6 0' }]],
      sliders: [['path', { d: 'M4 7h9M17 7h3M4 17h3M11 17h9' }], ['circle', { cx: 15, cy: 7, r: 2.2 }], ['circle', { cx: 9, cy: 17, r: 2.2 }]],
      quiz: [['rect', { x: 5, y: 3, width: 14, height: 18, rx: 3 }], ['path', { d: 'M9 8h6M9 12h6M9 16h3' }]],
      check: [['path', { d: 'M5 12.5l4.2 4.2L19 6.8' }]],
      copy: [['rect', { x: 8, y: 8, width: 11, height: 11, rx: 2 }], ['path', { d: 'M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2' }]],
      reset: [['path', { d: 'M4 11a8 8 0 1114.3 5M4 4v7h7' }]],
      book: [['path', { d: 'M4 5.5c3-1 5.5-.8 8 .8 2.5-1.6 5-1.8 8-.8v13c-3-1-5.5-.8-8 .8-2.5-1.6-5-1.8-8-.8z M12 6.3v13' }]],
    };
    const content = (shapes[props.name] || shapes.spark).map((entry, i) => h(entry[0], Object.assign({ key: i }, entry[1])));
    return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { display: 'block', flex: '0 0 auto' } }, content);
  }

  function Orb(props) {
    return h('div', { className: 'csl-orb', 'aria-hidden': true },
      h('svg', { viewBox: '0 0 280 280', fill: 'none' },
        h('defs', null,
          h('radialGradient', { id: 'cslOrbGlow', cx: '46%', cy: '44%', r: '54%' },
            h('stop', { offset: '0%', stopColor: props.a, stopOpacity: '0.5' }),
            h('stop', { offset: '58%', stopColor: props.b, stopOpacity: '0.15' }),
            h('stop', { offset: '100%', stopColor: props.b, stopOpacity: '0' })),
          h('linearGradient', { id: 'cslOrbLine', x1: '0%', y1: '0%', x2: '100%', y2: '100%' },
            h('stop', { offset: '0%', stopColor: '#ffffff', stopOpacity: '0.9' }),
            h('stop', { offset: '48%', stopColor: props.a, stopOpacity: '0.7' }),
            h('stop', { offset: '100%', stopColor: props.b, stopOpacity: '0.05' }))),
        h('circle', { cx: 142, cy: 144, r: 128, fill: 'url(#cslOrbGlow)' }),
        h('circle', { cx: 142, cy: 144, r: 86, stroke: 'url(#cslOrbLine)', strokeOpacity: '0.42', strokeWidth: '1' }),
        h('circle', { cx: 142, cy: 144, r: 62, stroke: 'url(#cslOrbLine)', strokeWidth: '1.3', strokeDasharray: '4 9', strokeOpacity: '0.68' }),
        h('ellipse', { cx: 142, cy: 144, rx: 105, ry: 38, transform: 'rotate(-24 142 144)', stroke: 'url(#cslOrbLine)', strokeWidth: '1.4', strokeOpacity: '0.5' }),
        h('ellipse', { cx: 142, cy: 144, rx: 104, ry: 27, transform: 'rotate(55 142 144)', stroke: props.b, strokeOpacity: '0.3', strokeWidth: '1' }),
        h('circle', { cx: 188, cy: 144, r: 6.5, fill: '#eaffff', fillOpacity: '0.92' }),
        h('circle', { cx: 188, cy: 144, r: 13, stroke: props.a, strokeOpacity: '0.55', strokeWidth: '1' }),
        h('path', { d: 'M59 192l22-23 19 4 25-30 21 22 20-17', stroke: props.a, strokeOpacity: '0.5', strokeWidth: '1.4', strokeLinejoin: 'round', strokeLinecap: 'round' }),
        h('circle', { cx: 228, cy: 95, r: 2.5, fill: props.a, fillOpacity: '0.9' }),
        h('circle', { cx: 80, cy: 98, r: 1.8, fill: '#e7ffff', fillOpacity: '0.58' }),
        h('circle', { cx: 101, cy: 208, r: 1.8, fill: props.b, fillOpacity: '0.8' }))
    );
  }

  function ExposureLab(props) {
    const config = props.config || {};
    const initial = Number.isFinite(Number(config.initialEv)) ? Math.max(-3, Math.min(3, Number(config.initialEv))) : 0;
    const [ev, setEv] = useState(initial);
    const factor = Math.pow(2, ev);
    const outputs = SCENE.map(item => {
      const raw = item.input * factor;
      return { input: item.input, out: Math.max(0, Math.min(255, Math.round(raw))), high: raw > 255, low: raw < 0.5 };
    });
    const highCount = outputs.filter(x => x.high).length;
    const lowCount = outputs.filter(x => x.low).length;
    const x0 = 24, x1 = 344, y0 = 14, y1 = 128;
    const px = input => x0 + (input / 255) * (x1 - x0);
    const py = output => y1 - (output / 255) * (y1 - y0);
    let d = '';
    for (let i = 0; i <= 255; i += 5) {
      if (i !== 0) { /* keep every knot explicit for a stable clip plateau */ }
      const raw = i * factor;
      const o = Math.max(0, Math.min(255, raw));
      d += (i === 0 ? 'M' : ' L') + px(i).toFixed(2) + ' ' + py(o).toFixed(2);
    }
    d += ' L' + px(255).toFixed(2) + ' ' + py(255).toFixed(2);
    const gridLines = [0, 64, 128, 192, 255].map(v => h('line', { key: 'x' + v, className: 'csl-curve-grid', x1: px(v), x2: px(v), y1: y0, y2: y1, strokeWidth: .65 }));
    const yLines = [0, 64, 128, 192, 255].map(v => h('line', { key: 'y' + v, className: 'csl-curve-grid', x1: x0, x2: x1, y1: py(v), y2: py(v), strokeWidth: .65 }));
    let status;
    if (highCount && lowCount) status = '两端都被剪切：亮部压成纯白，暗部压成纯黑，中间层次被挤压。';
    else if (highCount) status = '高光剪切：有 ' + highCount + ' 个亮部色块被压成纯白（255），原本的层次消失。';
    else if (lowCount) status = '暗部剪切：有 ' + lowCount + ' 个暗部色块被压成纯黑（0），阴影里的差异消失。';
    else status = '五个色块都在 0–255 之间：高光与暗部细节都还保留着。';
    const p = ((ev + 3) / 6 * 100).toFixed(2) + '%';
    return h('section', { className: 'csl-lab', 'data-visual': 'lab', 'aria-label': config.title || '交互实验' },
      h('div', { className: 'csl-lab-head' },
        h('div', { className: 'csl-lab-heading' },
          h('div', { className: 'csl-lab-badge' }, h(Icon, { name: 'sliders', size: 18 })),
          h('div', null,
            h('h3', { className: 'csl-lab-title' }, config.title || '曝光模拟器 · 拖动光源，观察剪切'),
            h('p', { className: 'csl-lab-hint' }, config.hint || '同一场景的五个亮度色块，乘以 2 的 EV 次方后截断到 8 位范围 0–255。'))),
        h('span', { className: 'csl-live' }, h('i', { className: 'csl-live-dot' }), 'LIVE LAB')),
      h('div', { className: 'csl-lab-grid' },
        h('div', { className: 'csl-scene-wrap' },
          h('div', { className: 'csl-mini-label' }, h('span', null, '输出预览 · 8 位灰度'), h('span', null, '0 — 255')),
          h('div', { className: 'csl-scene', role: 'img', 'aria-label': '曝光补偿 ' + (ev >= 0 ? '+' : '') + ev.toFixed(1) + ' EV 时的五个输出色块' },
            outputs.map((item, index) => {
              const style = { backgroundColor: 'rgb(' + item.out + ',' + item.out + ',' + item.out + ')' };
              return h('div', { key: SCENE[index].label, className: 'csl-chip' + (item.high ? ' clip-high' : item.low ? ' clip-low' : ''), style },
                (item.high || item.low) ? h('span', { className: 'csl-chip-x', title: item.high ? '高光剪切到 255' : '暗部剪切到 0' }, item.high ? 'H' : 'L') : null);
            })),
          h('div', { className: 'csl-scene-ticks' }, SCENE.map(item => h('span', { key: item.label, className: 'csl-scene-tick' }, item.label + ' ' + item.input)))),
        h('div', { className: 'csl-plot-wrap' },
          h('div', { className: 'csl-mini-label' }, h('span', null, '色调响应曲线'), h('span', null, '输出上限 255')),
          h('svg', { className: 'csl-curve', viewBox: '0 0 360 148', role: 'img', 'aria-label': '输入亮度到输出亮度的响应曲线，当前曝光补偿 ' + ev.toFixed(1) + ' EV' },
            gridLines, yLines,
            h('line', { x1: px(0), x2: px(255), y1: py(0), y2: py(255), stroke: '#8c8c8c', strokeWidth: .75, strokeDasharray: '4 4' }),
            h('line', { x1: px(0), x2: px(255), y1: py(255), y2: py(255), stroke: '#bf8d54', strokeWidth: .8, strokeDasharray: '4 4' }),
            h('path', { d, fill: 'none', stroke: '#32a8cc', strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' }),
            outputs.map((item, index) => h('circle', { key: 'pt' + index, cx: px(item.input), cy: py(item.out), r: 2.5, fill: item.high ? '#efa24c' : item.low ? '#8ab4d8' : '#e6e6e6', stroke: '#343434', strokeWidth: .8 })),
            h('text', { className: 'csl-curve-text', x: x0, y: y1 + 13, fontSize: 8.5, fontFamily: 'system-ui, sans-serif' }, '输入 0'),
            h('text', { className: 'csl-curve-text', x: x1, y: y1 + 13, fontSize: 8.5, textAnchor: 'end', fontFamily: 'system-ui, sans-serif' }, '输入 255'),
            h('text', { x: x1 - 2, y: py(255) - 4, fontSize: 8, fill: '#d39a59', textAnchor: 'end', fontFamily: 'system-ui, sans-serif' }, '输出上限 255')))),
      h('div', { className: 'csl-controls' },
        h('div', { className: 'csl-readout-row' },
          h('div', { className: 'csl-ev' }, h('span', { className: 'csl-ev-number' }, (ev >= 0 ? '+' : '') + ev.toFixed(1)), h('span', { className: 'csl-ev-unit' }, 'EV')),
          h('span', { className: 'csl-mult' }, '亮度增益 ', h('b', null, factor.toFixed(2) + '×')),
          h('button', { type: 'button', className: 'csl-reset', onClick: () => setEv(0), title: '恢复 0 EV 基准曝光' }, '复位 0 EV')),
        h('div', { className: 'csl-range-wrap' },
          h('input', { className: 'csl-range', type: 'range', min: '-3', max: '3', step: 'any', value: ev, 'aria-label': '曝光补偿，单位 EV', 'aria-valuetext': (ev >= 0 ? '+' : '') + ev.toFixed(1) + ' EV', onChange: event => setEv(Number(event.target.value)), style: { '--p': p } })),
        h('div', { className: 'csl-ticks' }, ['−3 欠曝', '−1.5', '0 基准', '+1.5', '+3 过曝'].map((x, i) => h('span', { key: i }, x)))),
      h('div', { className: 'csl-status-row' },
        h('div', { className: 'csl-status' + (highCount || lowCount ? ' warn' : ''), role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'csl-status-icon', style: { background: 'transparent' } }, h(Icon, { name: highCount || lowCount ? 'alert' : 'check', size: 17 })),
          h('span', null, status + ' ') ))
    );
  }

  function quizDraft(questions, answers, images = [], extraNote = '', options = {}) {
    const safeImages = Array.isArray(images) ? images : [];
    const isRemedial = Boolean(options && options.isRemedial);
    const normalized = questions.map((q, index) => {
      const value = answers[q.key];
      const filled = Array.isArray(value) ? value.length > 0 : isFilled(value);
      // 填空题与打字计算题不做“仅限纯数字”的硬性输入拦截：允许自由输入单位（如 10ms）、文字、公式或「不会」。
      const invalid = false;
      const coveredByImage = safeImages.some((img) => img && (img.questionTarget === 'all' || Number(img.questionTarget) === index + 1));
      return { ...q, index, value, invalid, answered: filled, coveredByImage };
    });
    const pending = normalized.filter(q => !q.answered).map(q => q.index + 1);
    const uncoveredPending = normalized.filter(q => !q.answered && !q.coveredByImage).map(q => q.index + 1);
    const textParts = normalized.filter(q => q.answered).map(q =>
      '第' + (q.index + 1) + '题：' + (Array.isArray(q.value) ? q.value.join('') : String(q.value).trim())
    );
    const answerText = textParts.join('；');
    const hasImages = safeImages.length > 0;
    const note = String(extraNote || '').trim();
    const messageLines = [];
    if (answerText) messageLines.push((isRemedial ? '我的补测答题卡答案：' : '我的答题卡答案：') + answerText);
    if (hasImages) {
      const mapping = safeImages.map((img, i) => {
        const targetLabel = img.questionTarget === 'all' || !img.questionTarget ? '全部/综合题目' : '第 ' + img.questionTarget + ' 题';
        return '图' + (i + 1) + '（' + targetLabel + (img.name ? ' · ' + img.name : '') + '）';
      }).join('、');
      messageLines.push('附' + (isRemedial ? '补测' : '') + '手写解答图片 ' + safeImages.length + ' 张：' + mapping + '。请结合图片中的解题步骤批改并分析错因。');
    }
    if (note) messageLines.push('补充说明：' + note);
    const sendText = messageLines.join('\n');
    const canSend = Boolean(answerText) || hasImages;
    return {
      normalized,
      pending,
      uncoveredPending,
      answerText,
      sendText,
      hasImages,
      canCopy: Boolean(answerText),
      canSend,
    };
  }

  const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const MAX_QUIZ_IMAGES = 6;
  const MAX_QUIZ_IMAGE_BYTES = 10 * 1024 * 1024;

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      if (typeof FileReader === 'undefined') {
        reject(new Error('当前环境不支持读取图片'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('读取图片失败'));
      reader.readAsDataURL(file);
    });
  }

  function Quiz(props) {
    const quiz = props.quiz || {};
    const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
    const sessionId = props.sessionId || '';
    const sendHandler = props.onSend || props.hostBridge?.send || null;
    const [answers, setAnswers] = useState({});
    const [images, setImages] = useState([]);
    const [extraNote, setExtraNote] = useState('');
    const [dragOver, setDragOver] = useState(false);
    const [uploadErr, setUploadErr] = useState('');
    const [lightbox, setLightbox] = useState(null);
    const [sendState, setSendState] = useState({ status: 'idle', message: '' });
    const [copyState, setCopyState] = useState('idle');
    const fileInputRef = useRef(null);
    const sendingRef = useRef(false);

    function markDirty() {
      setCopyState('idle');
      setSendState((prev) => (prev.status === 'sent' ? { status: 'dirty', message: '答案已修改，可点击重新发送给导师。' } : prev.status === 'error' ? { status: 'idle', message: '' } : prev));
    }
    function choose(q, key) {
      markDirty();
      setAnswers(prev => {
        const current = prev[q.key];
        if (q.type === 'multiple') {
          const set = new Set(Array.isArray(current) ? current : []);
          if (set.has(key)) set.delete(key); else set.add(key);
          return Object.assign({}, prev, { [q.key]: Array.from(set).sort() });
        }
        return Object.assign({}, prev, { [q.key]: key });
      });
    }
    function setNumber(q, value) {
      markDirty();
      setAnswers(prev => Object.assign({}, prev, { [q.key]: value }));
    }
    async function addImageFiles(fileList) {
      setUploadErr('');
      const incoming = Array.from(fileList || []).filter(Boolean);
      if (!incoming.length) return;
      const errors = [];
      const added = [];
      for (const file of incoming) {
        if (images.length + added.length >= MAX_QUIZ_IMAGES) {
          errors.push('最多上传 ' + MAX_QUIZ_IMAGES + ' 张手写解答图片');
          break;
        }
        const mediaType = ALLOWED_IMAGE_TYPES.includes(file.type) ? file.type : '';
        if (!mediaType) {
          errors.push((file.name || '文件') + ' 格式不支持（仅支持 PNG/JPG/WebP/GIF）');
          continue;
        }
        if (file.size > MAX_QUIZ_IMAGE_BYTES) {
          errors.push((file.name || '图片') + ' 超过 10 MB 上限');
          continue;
        }
        try {
          const dataUrl = await readFileAsDataUrl(file);
          const comma = dataUrl.indexOf(',');
          const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
          added.push({
            id: 'img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
            file,
            name: file.name || ('handwriting-' + (images.length + added.length + 1) + '.' + mediaType.split('/')[1]),
            mediaType,
            size: file.size,
            previewUrl: dataUrl,
            data: base64,
            questionTarget: questions.length === 1 ? '1' : 'all',
          });
        } catch (err) {
          errors.push((file.name || '图片') + ' 读取失败');
        }
      }
      if (added.length) {
        markDirty();
        setImages((prev) => prev.concat(added));
      }
      if (errors.length) setUploadErr(errors.join('；'));
    }
    function removeImage(id) {
      markDirty();
      setImages((prev) => prev.filter((img) => img.id !== id));
      if (lightbox && lightbox.id === id) setLightbox(null);
    }
    function updateImageTarget(id, target) {
      markDirty();
      setImages((prev) => prev.map((img) => (img.id === id ? Object.assign({}, img, { questionTarget: target }) : img)));
    }
    function handlePaste(event) {
      const items = event.clipboardData && event.clipboardData.items;
      if (!items) return;
      const files = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type && items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length) {
        event.preventDefault();
        addImageFiles(files);
      }
    }

    const isRemedialQuiz = Boolean(props.isRemedial || quiz.isRemedial || quiz.mode === 'remedial' || /补测/.test(String(quiz.title || '')));
    const { normalized, pending, uncoveredPending, answerText, sendText, hasImages, canCopy, canSend } = quizDraft(questions, answers, images, extraNote, { isRemedial: isRemedialQuiz });
    const done = normalized.length - pending.length;
    const intro = normalized.length === 1 && String(quiz.prompt || '').trim() === String(normalized[0].prompt || '').trim() ? '' : quiz.prompt;
    const isSending = sendState.status === 'sending';
    const hasNativeSend = typeof sendHandler === 'function';

    async function submitAnswers() {
      if (!canSend || sendingRef.current) return;
      if (!hasNativeSend) {
        setSendState({ status: 'error', message: '当前预览环境未连接 DSH 会话，无法直发；请使用右侧复制按钮或打开 DSH 对话框。' });
        return;
      }
      sendingRef.current = true;
      setSendState({ status: 'sending', message: hasImages ? '正在上传手写图片并发送到当前导师会话…' : '正在发送到当前导师会话…' });
      try {
        await sendHandler({
          sessionId,
          text: sendText,
          images: images.map(({ file, name, mediaType, data, previewUrl, questionTarget }) => ({
            file, name, mediaType, data, previewUrl, questionTarget,
          })),
          meta: {
            questionCount: normalized.length,
            answeredCount: done,
            pending,
            uncoveredPending,
          },
        });
        setSendState({
          status: 'sent',
          message: hasImages
            ? '已发送文字与 ' + images.length + ' 张手写答案图片到当前导师会话，等待导师批改。'
            : '已发送到当前导师会话，等待导师判分。',
        });
      } catch (error) {
        setSendState({
          status: 'error',
          message: '发送失败（已保留你的答案与图片，可重试）：' + String((error && error.message) || error),
        });
      } finally {
        sendingRef.current = false;
      }
    }

    async function copyAnswers() {
      if (!canCopy) return;
      try {
        if (globalThis.navigator && globalThis.navigator.clipboard && globalThis.navigator.clipboard.writeText) {
          await globalThis.navigator.clipboard.writeText(sendText || answerText);
          setCopyState('copied');
          return;
        }
      } catch (error) { /* fall through */ }
      setCopyState('manual');
    }

    const buttonLabel = isSending
      ? '正在发送…'
      : sendState.status === 'sent'
        ? '已发送 · 重新发送'
        : sendState.status === 'dirty'
          ? '修改并重新发送'
          : sendState.status === 'error'
            ? '重试发送答案'
            : uncoveredPending.length
              ? (hasImages ? '发送图片与已答题目' : '发送部分答案')
              : hasImages
                ? '一键发送答案与手写图'
                : '一键发送答案';

    return h('section', { className: 'csl-quiz', 'aria-label': quiz.title || '随堂检验', onPaste: handlePaste },
      h('div', { className: 'csl-quiz-head' },
        h('div', { className: 'csl-quiz-badge' }, h(Icon, { name: 'quiz', size: 18 })),
        h('div', null,
          h('h3', { className: 'csl-quiz-title' }, quiz.title || '随堂检验'),
          intro ? h('p', { className: 'csl-quiz-prompt' }, renderRich(intro, 'quiz-intro')) : null)),
      h('div', { className: 'csl-questions' }, normalized.map(q => {
        const multiple = q.type === 'multiple';
        const isNumber = q.type === 'number';
        const isText = q.type === 'text' || (!Array.isArray(q.options) || !q.options.length);
        return h('div', { key: q.key, className: 'csl-question' },
          h('div', { className: 'csl-question-meta' },
            h('span', { className: 'csl-qno' }, String(q.index + 1)),
            h('span', { className: 'csl-qtype' }, TYPE_LABEL[q.type] || (isText ? '填空 / 简答' : '单选')),
            q.coveredByImage && !q.answered ? h('span', { className: 'csl-qtype', style: { color: '#7dd4e4' } }, '· 已附手写图') : null),
          h('p', { className: 'csl-qprompt' }, renderRich(q.prompt, 'q' + q.index)),
          isNumber ? h('div', null, h('input', {
            className: 'csl-num-input',
            type: 'text',
            placeholder: q.placeholder || '输入答案（支持数值、单位如 10ms、文字或「不会」，也可上传手写图）',
            'aria-label': '第' + (q.index + 1) + '题作答',
            value: q.value == null ? '' : q.value,
            onChange: event => setNumber(q, event.target.value),
          })) :
          isText ? h('div', null, h('textarea', {
            className: 'csl-text-input',
            rows: 2,
            placeholder: q.placeholder || '输入你的文字、公式或填空回答（支持任意文本或「不会」）',
            'aria-label': '第' + (q.index + 1) + '题作答',
            value: q.value == null ? '' : q.value,
            onChange: event => setNumber(q, event.target.value),
          })) :
          h('div', { className: 'csl-options', role: multiple ? 'group' : 'radiogroup', 'aria-label': '第' + (q.index + 1) + '题选项' }, (q.options || []).map((option, oi) => {
            const key = typeof option === 'object' && option ? option.key || option.label || String.fromCharCode(65 + oi) : String.fromCharCode(65 + oi);
            const rawText = typeof option === 'object' && option ? (option.text || option.label || '') : String(option);
            const text = rawText.replace(/^[A-H][.、:：]\s*/, '');
            const selected = multiple ? Array.isArray(q.value) && q.value.includes(key) : q.value === key;
            return h('button', { key, type: 'button', className: 'csl-opt' + (selected ? ' is-selected' : ''), role: multiple ? 'checkbox' : 'radio', 'aria-checked': selected ? 'true' : 'false', onClick: () => choose(q, key) },
              h('span', { className: 'csl-opt-key' }, key), h('span', { className: 'csl-opt-text' }, renderRich(text, 'opt' + q.index + '-' + oi)));
          })));
      })),
      h('div', {
        className: 'csl-upload-box' + (dragOver ? ' is-dragover' : ''),
        onDragOver: (e) => { e.preventDefault(); setDragOver(true); },
        onDragLeave: () => setDragOver(false),
        onDrop: (e) => { e.preventDefault(); setDragOver(false); addImageFiles(e.dataTransfer && e.dataTransfer.files); },
      },
        h('div', { className: 'csl-upload-head' },
          h('div', null,
            h('div', { className: 'csl-upload-title' }, '手写答案图片（可选 · 支持仅图片交卷）'),
            h('p', { className: 'csl-upload-sub' }, '拍照上传、拖拽图片到此处，或直接 Ctrl+V 粘贴截图；支持多张图片并指定对应题号。')),
          h('div', null,
            h('input', {
              ref: fileInputRef,
              type: 'file',
              accept: 'image/png,image/jpeg,image/webp,image/gif',
              multiple: true,
              style: { display: 'none' },
              onChange: (e) => { addImageFiles(e.target.files); e.target.value = ''; },
            }),
            h('button', {
              type: 'button',
              className: 'csl-upload-btn',
              onClick: () => fileInputRef.current && fileInputRef.current.click(),
            }, '+ 上传手写答案'))),
        images.length ? h('div', { className: 'csl-upload-grid' }, images.map((img, idx) =>
          h('div', { key: img.id, className: 'csl-upload-card' },
            h('div', { className: 'csl-upload-thumb-wrap', onClick: () => setLightbox(img), title: '点击放大预览' },
              h('img', { className: 'csl-upload-thumb', src: img.previewUrl, alt: '手写答案图 ' + (idx + 1) }),
              h('button', {
                type: 'button',
                className: 'csl-upload-del',
                'aria-label': '删除图片 ' + (idx + 1),
                onClick: (e) => { e.stopPropagation(); removeImage(img.id); },
              }, '×')),
            h('div', { className: 'csl-upload-meta' },
              h('span', { className: 'csl-upload-name', title: img.name }, '图' + (idx + 1) + ' · ' + img.name),
              h('span', null, Math.max(1, Math.round((img.size || 0) / 1024)) + 'KB')),
            h('select', {
              className: 'csl-upload-select',
              'aria-label': '图' + (idx + 1) + '对应题号',
              value: img.questionTarget || 'all',
              onChange: (e) => updateImageTarget(img.id, e.target.value),
            },
              h('option', { value: 'all' }, '对应：全部 / 多题'),
              questions.map((_, qi) => h('option', { key: qi, value: String(qi + 1) }, '对应：第 ' + (qi + 1) + ' 题')))))) : null,
        h('textarea', {
          className: 'csl-upload-note',
          rows: 2,
          value: extraNote,
          placeholder: '可选文字补充：例如「第 2 题推导过程写在图 1，不确定单位换算对不对」',
          'aria-label': '交卷补充说明',
          onChange: (e) => { markDirty(); setExtraNote(e.target.value); },
        }),
        uploadErr ? h('p', { className: 'csl-upload-err', role: 'alert' }, uploadErr) : null),
      lightbox ? h('div', { className: 'csl-lightbox', role: 'dialog', 'aria-modal': 'true', 'aria-label': '手写答案放大预览', onClick: () => setLightbox(null) },
        h('div', { className: 'csl-lightbox-inner', onClick: (e) => e.stopPropagation() },
          h('img', { className: 'csl-lightbox-img', src: lightbox.previewUrl, alt: lightbox.name || '手写答案预览' }),
          h('div', { className: 'csl-lightbox-bar' },
            h('span', null, lightbox.name || '手写答案图片'),
            h('button', { type: 'button', className: 'csl-lightbox-close', onClick: () => setLightbox(null) }, '关闭预览')))) : null,
      h('div', { className: 'csl-quiz-foot' },
        h('div', { className: 'csl-draft', role: 'status', 'aria-live': 'polite' },
          h('b', null, '已填 ' + done + '/' + normalized.length + (hasImages ? ' · 附 ' + images.length + ' 张手写图' : '')),
          uncoveredPending.length
            ? ' · 还有第 ' + uncoveredPending.join('、') + ' 题未作答（正式判分需收齐全部题目）'
            : ' · 已就绪，点击即可直接发送给当前导师判分',
          answerText
            ? h('span', { className: 'csl-answer-preview' }, '我的答案：' + answerText)
            : hasImages
              ? h('span', { className: 'csl-answer-preview' }, '将直接发送 ' + images.length + ' 张手写解答图片给导师批改。')
              : h('span', { className: 'csl-answer-preview' }, '选择选项、填写数值或上传手写解答图片后，点击右侧按钮直接发送给导师。'),
          sendState.message ? h('span', {
            className: 'csl-send-msg ' + (sendState.status === 'sent' ? 'is-ok' : sendState.status === 'error' ? 'is-err' : 'is-warn'),
          }, sendState.message) : null,
          copyState === 'copied' ? h('span', { className: 'csl-send-msg is-ok' }, '已复制答案文本到剪贴板。') : null,
          copyState === 'manual' ? h('span', { className: 'csl-send-msg is-warn' }, '剪贴板不可用，请照上方「我的答案」手动输入。') : null),
        h('div', { className: 'csl-quiz-actions' },
          h('button', {
            type: 'button',
            className: 'csl-submit' + (sendState.status === 'sent' ? ' is-sent' : sendState.status === 'error' ? ' is-error' : ''),
            disabled: !canSend || isSending,
            'data-quiz-submit': 'true',
            onClick: submitAnswers,
          }, h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } },
            h(Icon, { name: sendState.status === 'sent' ? 'check' : 'spark', size: 14 }),
            buttonLabel)),
          !hasNativeSend && canCopy ? h('button', { type: 'button', className: 'csl-copy-alt', onClick: copyAnswers }, '复制文本') : null)));
  }

  const VISUAL_TONES = ['compute', 'io', 'wait', 'system', 'done', 'idle'];
  const TONE_HEX = { a: '#5fc6d8', b: '#e0a45e', c: '#a78ce8', d: '#5fd3a5', e: '#ea7f95' };
  const LAB_KINDS = ['source', 'gaussian', 'bilateral', 'median', 'box', 'sharpen'];
  const LAB_KIND_LABEL = { source: '带噪图像', gaussian: '高斯滤波', bilateral: '双边滤波', median: '中值滤波', box: '均值滤波', sharpen: '锐化' };
  function cleanText(value, max) {
    return value == null ? '' : String(value).trim().slice(0, max || 120);
  }
  function finiteNumber(value) {
    if (value == null || value === '') return NaN;
    const number = Number(value);
    return Number.isFinite(number) ? number : NaN;
  }
  const VISUAL_TONE_KEYS = ['a', 'b', 'c', 'd', 'e'];
  const VISUAL_TITLES = {
    timeline: '跟着时间看一遍', flow: '把过程拆成几站', compare: '放在一起对比',
    matrix: '把数字摊开看', plot: '把关系画成曲线', memory: '地址空间地图',
    tree: '层级与归属', sequence: '谁和谁在交互', code: '逐行读代码',
    image: '看原图', custom: '手绘图解', html: '自定义图解',
  };
  function arrayOf(value) { return Array.isArray(value) ? value : []; }
  function boundedInt(value, min, max, fallback) {
    const number = Math.round(finiteNumber(value));
    if (!Number.isFinite(number)) return fallback;
    return Math.max(min, Math.min(max, number));
  }
  function tonePick(value, fallback) {
    const tone = String(value || '').toLowerCase();
    return VISUAL_TONE_KEYS.includes(tone) ? tone : fallback;
  }
  function imageRef(value, max) {
    const raw = cleanText(value, max || 400).replace(/\\/g, '/');
    if (!raw) return '';
    if (/^https:\/\//i.test(raw)) return raw;
    if (!/^[a-z0-9._-][a-z0-9._/-]*\.(?:png|jpe?g|gif|webp|svg)$/i.test(raw)) return '';
    return raw.replace(/^\/+/, '');
  }
  // 模型偶尔会带一点多余字段或缺字段；图示解析必须宽容，但不能把无效坐标或未知类型交给 React 渲染。
  function normalizeVisual(raw, context = "") {
    if (raw === "auto") raw = { type: "studio" };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const type = String(raw.type || '').toLowerCase();
    if (type === "studio") return normalizeStudio(raw, context);
    if (experimentTypes.includes(type)) return normalizeExperiment({...raw,type});
    const title = cleanText(raw.title, 90) || VISUAL_TITLES[type] || '图解';
    const lead = cleanText(raw.lead || raw.hint, 180);
    if (type === 'timeline') {
      const max = finiteNumber(raw.max);
      if (!(max > 0 && max <= 100000)) return null;
      const stepNumber = finiteNumber(raw.step);
      const step = stepNumber > 0 && stepNumber <= max ? stepNumber : (max < 1 ? max / 100 : 1);
      const clamp = value => Math.max(0, Math.min(max, value));
      const startNumber = finiteNumber(raw.start);
      const tracks = [];
      for (const rawTrack of (Array.isArray(raw.tracks) ? raw.tracks.slice(0, 4) : [])) {
        if (!rawTrack || typeof rawTrack !== 'object') continue;
        const rows = [];
        for (const rawRow of (Array.isArray(rawTrack.rows) ? rawTrack.rows.slice(0, 4) : [])) {
          if (!rawRow || typeof rawRow !== 'object') continue;
          const segments = [];
          for (const rawSeg of (Array.isArray(rawRow.segments) ? rawRow.segments.slice(0, 16) : [])) {
            if (!rawSeg || typeof rawSeg !== 'object') continue;
            const from = clamp(finiteNumber(rawSeg.from));
            const to = clamp(finiteNumber(rawSeg.to));
            if (!Number.isFinite(from) || !Number.isFinite(to) || !(to > from)) continue;
            const rawTone = String(rawSeg.tone || '').toLowerCase();
            segments.push({
              from, to,
              series: ['a', 'b', 'c'].includes(rawSeg.series) ? rawSeg.series : '',
              label: cleanText(rawSeg.label, 36) || '…',
              tone: VISUAL_TONES.includes(rawTone) ? rawTone : 'compute',
            });
          }
          if (!segments.length) continue;
          segments.sort((a, b) => a.from - b.from || a.to - b.to);
          if (segments.some((seg, i) => i && seg.from < segments[i - 1].to)) {
            return { type: 'invalid', title, lead: '同一行的时间段重叠，无法确定当前状态。请核对起止时间，或将并发活动分行。' };
          }
          rows.push({ label: cleanText(rawRow.label, 24) || '资源', segments });
        }
        if (!rows.length) continue;
        const markers = [];
        for (const rawMarker of (Array.isArray(rawTrack.markers) ? rawTrack.markers.slice(0, 4) : [])) {
          if (!rawMarker || typeof rawMarker !== 'object') continue;
          const at = finiteNumber(rawMarker.at);
          if (!Number.isFinite(at) || at < 0 || at > max) continue;
          markers.push({ at, label: cleanText(rawMarker.label, 24) });
        }
        tracks.push({
          name: cleanText(rawTrack.name, 30) || ('方案 ' + (tracks.length + 1)),
          total: cleanText(rawTrack.total, 40),
          rows, markers,
        });
      }
      if (!tracks.length) return null;
      return {
        type: 'timeline', title, lead, max, step, unit: cleanText(raw.unit, 8) || 'ms',
        start: clamp(Number.isFinite(startNumber) ? startNumber : 0), tracks,
      };
    }
    if (type === 'flow') {
      const nodes = [];
      for (const rawNode of (Array.isArray(raw.nodes) ? raw.nodes.slice(0, 6) : [])) {
        if (typeof rawNode === 'string') {
          const label = cleanText(rawNode, 28);
          if (label) nodes.push({ label, detail: label });
          continue;
        }
        if (!rawNode || typeof rawNode !== 'object') continue;
        const label = cleanText(rawNode.label, 28);
        const detail = cleanText(rawNode.detail || rawNode.description || rawNode.text, 190);
        if (!label && !detail) continue;
        nodes.push({ label: label || cleanText(detail, 28), detail: detail || label });
      }
      if (nodes.length < 2) return null;
      return { type: 'flow', title, lead, nodes };
    }
    if (type === 'compare') {
      const columns = (Array.isArray(raw.columns) ? raw.columns.slice(0, 4) : []).map(cell => cleanText(cell, 28)).filter(Boolean);
      if (columns.length < 2) return null;
      const rows = (Array.isArray(raw.rows) ? raw.rows.slice(0, 10) : [])
        .filter(Array.isArray)
        .map(row => columns.map((col, ci) => cleanText(row[ci], 130)))
        .filter(row => row.some(Boolean));
      if (!rows.length) return null;
      return { type: 'compare', title, lead, columns, rows, note: cleanText(raw.note, 180) };
    }
    if (type === 'lab') {
      const controls = [];
      const ids = new Set();
      for (const rawControl of (Array.isArray(raw.controls) ? raw.controls.slice(0, 4) : [])) {
        if (!rawControl || typeof rawControl !== 'object') continue;
        const min = finiteNumber(rawControl.min);
        const max = finiteNumber(rawControl.max);
        if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min || max - min > 10000) continue;
        let id = cleanText(rawControl.id, 16) || ('p' + controls.length);
        if (ids.has(id)) id = id + '-' + controls.length;
        ids.add(id);
        const stepNumber = finiteNumber(rawControl.step);
        const step = stepNumber > 0 && stepNumber <= max - min ? stepNumber : Math.max((max - min) / 100, 0.01);
        const valueNumber = finiteNumber(rawControl.value != null ? rawControl.value : rawControl.default);
        const fallback = Math.round(((min + max) / 2) / step) * step;
        controls.push({
          id, label: cleanText(rawControl.label, 24) || id, unit: cleanText(rawControl.unit, 8),
          min, max, step, value: Math.max(min, Math.min(max, Number.isFinite(valueNumber) ? valueNumber : fallback)),
        });
      }
      if (!controls.length) return null;
      const hasControl = id => controls.some(control => control.id === id);
      const paramOf = value => {
        const number = finiteNumber(value);
        if (Number.isFinite(number)) return { fixed: number };
        const id = cleanText(value, 16);
        return id && hasControl(id) ? { id } : null;
      };
      const panels = [];
      for (const rawPanel of (Array.isArray(raw.panels) ? raw.panels.slice(0, 4) : [])) {
        if (!rawPanel || typeof rawPanel !== 'object') continue;
        const kind = String(rawPanel.kind || rawPanel.filter || '').toLowerCase();
        if (!LAB_KINDS.includes(kind)) continue;
        const panel = { kind, label: cleanText(rawPanel.label, 16) || LAB_KIND_LABEL[kind] };
        if (kind === 'gaussian') panel.sigma = paramOf(rawPanel.sigma) || { fixed: 2 };
        if (kind === 'bilateral') { panel.sd = paramOf(rawPanel.sd) || { fixed: 3 }; panel.sr = paramOf(rawPanel.sr) || { fixed: 60 }; }
        if (kind === 'box') panel.radius = Math.max(1, Math.min(5, Math.round(finiteNumber(rawPanel.radius) || 2)));
        if (kind === 'median') panel.radius = Math.max(1, Math.min(3, Math.round(finiteNumber(rawPanel.radius) || 1)));
        if (kind === 'sharpen') { panel.sigma = paramOf(rawPanel.sigma) || { fixed: 1.2 }; panel.amount = Math.max(0, Math.min(3, finiteNumber(rawPanel.amount) || 1)); }
        panels.push(panel);
      }
      if (panels.length < 2) return null;
      let weights = null;
      const rawWeights = raw.weights || raw.weight;
      if (rawWeights && typeof rawWeights === 'object') {
        const sigma = paramOf(rawWeights.sigma != null ? rawWeights.sigma : rawWeights.sr);
        const center = finiteNumber(rawWeights.center);
        const neighbors = (Array.isArray(rawWeights.neighbors) ? rawWeights.neighbors.slice(0, 4) : []).map(rawNeighbor => {
          if (rawNeighbor == null) return null;
          const gray = typeof rawNeighbor === 'object' ? finiteNumber(rawNeighbor.gray != null ? rawNeighbor.gray : rawNeighbor.value) : finiteNumber(rawNeighbor);
          if (!Number.isFinite(gray)) return null;
          return { gray: Math.max(0, Math.min(255, Math.round(gray))), label: typeof rawNeighbor === 'object' ? cleanText(rawNeighbor.label, 12) : '' };
        }).filter(Boolean);
        if (sigma && neighbors.length && Number.isFinite(center)) {
          weights = {
            label: cleanText(rawWeights.label, 30) || '相同距离的两个邻居',
            center: Math.max(0, Math.min(255, Math.round(center))), neighbors, sigma,
            note: cleanText(rawWeights.note, 60),
          };
        }
      }
      const seedNumber = finiteNumber(raw.seed);
      return {
        type: 'lab', title: cleanText(raw.title, 60) || '参数实验台', lead,
        controls, panels, weights, seed: Number.isFinite(seedNumber) ? Math.abs(Math.round(seedNumber)) % 2147483647 : 7,
      };
    }
    if (type === 'matrix') {
      const panels = [];
      for (const rawPanel of arrayOf(raw.panels).slice(0, 3)) {
        if (!rawPanel || typeof rawPanel !== 'object') continue;
        const rows = [];
        for (const rawRow of arrayOf(rawPanel.rows || rawPanel.cells).slice(0, 12)) {
          const cells = arrayOf(rawRow).slice(0, 16).map((cell) => (
            typeof cell === 'number' ? compactNumber(cell) : cleanText(cell, 12)
          ));
          if (cells.length) rows.push(cells);
        }
        if (!rows.length) continue;
        const width = Math.max.apply(null, rows.map((row) => row.length));
        rows.forEach((row) => { while (row.length < width) row.push(''); });
        const windowRaw = rawPanel.highlight || rawPanel.window;
        let highlight = null;
        if (windowRaw && typeof windowRaw === 'object') {
          const row = boundedInt(windowRaw.row != null ? windowRaw.row : windowRaw.r, 0, rows.length - 1, 0);
          const col = boundedInt(windowRaw.col != null ? windowRaw.col : windowRaw.c, 0, width - 1, 0);
          const spanRow = boundedInt(windowRaw.h || windowRaw.height, 1, rows.length - row, 1);
          const spanCol = boundedInt(windowRaw.w || windowRaw.width, 1, width - col, 1);
          highlight = { row, col, h: spanRow, w: spanCol, label: cleanText(windowRaw.label, 34) };
        }
        panels.push({
          label: cleanText(rawPanel.label, 28),
          rows, highlight,
          note: cleanText(rawPanel.note, 100),
          heat: rawPanel.heat !== false,
        });
      }
      if (!panels.length) return null;
      const outputRaw = raw.output;
      const output = outputRaw && typeof outputRaw === 'object' && (outputRaw.value != null || outputRaw.label)
        ? {
          label: cleanText(outputRaw.label, 36) || '结果',
          value: cleanText(outputRaw.value, 40),
          note: cleanText(outputRaw.note, 110),
        } : null;
      return { type: 'matrix', title, lead, panels, output, note: cleanText(raw.note, 140) };
    }
    if (type === 'plot') {
      const xRaw = raw.x && typeof raw.x === 'object' ? raw.x : {};
      const yRaw = raw.y && typeof raw.y === 'object' ? raw.y : {};
      const rangeOf = (source) => {
        const min = finiteNumber(source.min), max = finiteNumber(source.max);
        return Number.isFinite(min) && Number.isFinite(max) && max > min ? { min, max } : null;
      };
      const curves = [];
      for (const rawCurve of arrayOf(raw.curves).slice(0, 4)) {
        if (!rawCurve || typeof rawCurve !== 'object') continue;
        const expr = String(rawCurve.expr || rawCurve.f || '').trim();
        if (expr && !compilePlotExpr(expr)) {
          return { type: 'invalid', title, lead: '曲线表达式无法解析，请核对括号、乘号和函数名。' };
        }
        const points = [];
        for (const point of arrayOf(rawCurve.points).slice(0, 240)) {
          if (!Array.isArray(point)) continue;
          const px = finiteNumber(point[0]), py = finiteNumber(point[1]);
          if (Number.isFinite(px) && Number.isFinite(py)) points.push([px, py]);
        }
        if (!expr && points.length < 2) continue;
        curves.push({
          label: cleanText(rawCurve.label, 28) || ('曲线 ' + (curves.length + 1)),
          expr: expr || '', points,
          tone: tonePick(rawCurve.tone, VISUAL_TONE_KEYS[curves.length % 3]),
          dashed: Boolean(rawCurve.dashed),
        });
      }
      if (!curves.length) return null;
      const markers = [];
      for (const rawMarker of arrayOf(raw.markers || raw.points).slice(0, 12)) {
        const x = finiteNumber(rawMarker && (rawMarker.x != null ? rawMarker.x : rawMarker[0]));
        const y = finiteNumber(rawMarker && (rawMarker.y != null ? rawMarker.y : rawMarker[1]));
        if (Number.isFinite(x) && Number.isFinite(y)) markers.push({ x, y, label: cleanText(rawMarker.label, 28) });
      }
      return {
        type: 'plot', title, lead, curves, markers,
        x: { label: cleanText(xRaw.label, 24) || 'x', min: rangeOf(xRaw) ? rangeOf(xRaw).min : NaN, max: rangeOf(xRaw) ? rangeOf(xRaw).max : NaN },
        y: { label: cleanText(yRaw.label, 24) || 'y', min: rangeOf(yRaw) ? rangeOf(yRaw).min : NaN, max: rangeOf(yRaw) ? rangeOf(yRaw).max : NaN },
        readout: raw.readout !== false,
        note: cleanText(raw.note, 140),
      };
    }
    if (type === 'memory') {
      const blocks = [];
      for (const rawBlock of arrayOf(raw.blocks).slice(0, 10)) {
        if (!rawBlock || typeof rawBlock !== 'object') continue;
        const label = cleanText(rawBlock.label, 30);
        if (!label) continue;
        const size = finiteNumber(rawBlock.size);
        blocks.push({
          label,
          size: Number.isFinite(size) && size > 0 ? Math.min(40, Math.max(0.6, size)) : 1,
          tone: tonePick(rawBlock.tone, 'a'),
          from: cleanText(rawBlock.from, 18),
          to: cleanText(rawBlock.to, 18),
          note: cleanText(rawBlock.note || rawBlock.sub, 90),
        });
      }
      if (blocks.length < 2) return null;
      return {
        type: 'memory', title, lead, blocks,
        unit: cleanText(raw.unit, 12),
        note: cleanText(raw.note, 140),
      };
    }
    if (type === 'tree') {
      const nodes = [];
      const seen = new Set();
      for (const rawNode of arrayOf(raw.nodes).slice(0, 40)) {
        if (!rawNode || typeof rawNode !== 'object') continue;
        let id = cleanText(rawNode.id, 24) || ('n' + nodes.length);
        if (seen.has(id)) id = id + '-' + nodes.length;
        seen.add(id);
        nodes.push({
          id,
          label: cleanText(rawNode.label, 28) || id,
          parent: cleanText(rawNode.parent, 24),
          note: cleanText(rawNode.note, 80),
          tone: tonePick(rawNode.tone, 'a'),
        });
      }
      if (nodes.length < 2) return null;
      const known = new Set(nodes.map((node) => node.id));
      nodes.forEach((node) => {
        if (!node.parent || node.parent === node.id) { node.parent = ''; return; }
        if (!known.has(node.parent)) { node.parent = ''; return; }
        let cursor = node.parent, guard = 0;
        while (cursor && guard < 20) { if (cursor === node.id) { node.parent = ''; break; } const next = nodes.find((item) => item.id === cursor); cursor = next ? next.parent : ''; guard += 1; }
      });
      const path = arrayOf(raw.path).map((item) => cleanText(item, 24)).filter((id) => known.has(id));
      return { type: 'tree', title, lead, nodes, path, note: cleanText(raw.note, 140) };
    }
    if (type === 'sequence') {
      const actors = [];
      for (const rawActor of arrayOf(raw.actors).slice(0, 5)) {
        const name = typeof rawActor === 'string' ? cleanText(rawActor, 18) : cleanText(rawActor && (rawActor.name || rawActor.label), 18);
        if (!name) continue;
        actors.push({
          name,
          sub: typeof rawActor === 'object' ? cleanText(rawActor.sub || rawActor.role, 22) : '',
          tone: tonePick(typeof rawActor === 'object' ? rawActor.tone : '', VISUAL_TONE_KEYS[actors.length % 5]),
        });
      }
      if (actors.length < 2) return null;
      const messages = [];
    const findActor = (value) => {
      // 同时接受角色下标（规范写法）与角色名（旧稿兼容）。
      if (Number.isInteger(value) && value >= 0 && value < actors.length) return value;
      const name = cleanText(value, 18);
      return actors.findIndex((actor) => actor.name === name);
    };
      for (const rawMessage of arrayOf(raw.messages).slice(0, 14)) {
        if (!rawMessage || typeof rawMessage !== 'object') continue;
        const from = findActor(rawMessage.from);
        const to = findActor(rawMessage.to);
        if (from < 0 || to < 0) continue;
        messages.push({
          from, to,
          label: cleanText(rawMessage.label, 36) || '消息',
          detail: cleanText(rawMessage.detail || rawMessage.note, 160),
          tone: tonePick(rawMessage.tone, 'a'),
          dashed: Boolean(rawMessage.dashed),
        });
      }
      if (!messages.length) return null;
      return { type: 'sequence', title, lead, actors, messages, note: cleanText(raw.note, 140) };
    }
    if (type === 'code') {
      const code = String(raw.code == null ? '' : raw.code).replace(/\r\n?/g, '\n').slice(0, 6000);
      if (!code.trim()) return null;
      const lines = code.split('\n').slice(0, 80);
      const start = boundedInt(raw.start || raw.startLine, 1, 9999, 1);
      const notes = [];
      for (const rawNote of arrayOf(raw.lines).slice(0, 80)) {
        const n = boundedInt(rawNote && rawNote.n, start, start + lines.length - 1, 0);
        if (!n) continue;
        notes.push({ n, note: cleanText(rawNote.note || rawNote.text, 120), tone: tonePick(rawNote.tone, 'a') });
      }
      const steps = [];
      for (const rawStep of arrayOf(raw.steps).slice(0, 8)) {
        if (!rawStep || typeof rawStep !== 'object') continue;
        const stepLines = arrayOf(rawStep.lines || rawStep.n)
          .map((value) => boundedInt(value, start, start + lines.length - 1, 0))
          .filter((value, index, list) => value && list.indexOf(value) === index);
        if (!stepLines.length) continue;
        steps.push({ lines: stepLines, label: cleanText(rawStep.label, 26) || ('步骤 ' + (steps.length + 1)), note: cleanText(rawStep.note, 180) });
      }
      return { type: 'code', title, lead, lang: cleanText(raw.lang, 16), lines, start, notes, steps, note: cleanText(raw.note, 140) };
    }
    if (type === 'image') {
      const ref = imageRef(raw.ref || raw.file || raw.path, 300);
      const src = cleanText(raw.src || raw.url, 500);
      const compareRaw = raw.compare;
      let compare = null;
      if (compareRaw && typeof compareRaw === 'object') {
        const before = imageRef(compareRaw.before || compareRaw.left, 300);
        const after = imageRef(compareRaw.after || compareRaw.right, 300);
        if (before && after) {
          compare = {
            before, after,
            beforeLabel: cleanText(compareRaw.beforeLabel, 20) || '前',
            afterLabel: cleanText(compareRaw.afterLabel, 20) || '后',
          };
        }
      }
      const hotspots = [];
      for (const rawSpot of arrayOf(raw.hotspots).slice(0, 8)) {
        const x = finiteNumber(rawSpot && rawSpot.x), y = finiteNumber(rawSpot && rawSpot.y);
        if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
        hotspots.push({
          x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)),
          label: cleanText(rawSpot.label, 30) || String(hotspots.length + 1),
          note: cleanText(rawSpot.note, 200),
        });
      }
      if (!compare && !(ref || /^https:\/\//i.test(src))) return null;
      return {
        type: 'image', title, lead, ref, src: /^https:\/\//i.test(src) ? src : '', compare, hotspots,
        alt: cleanText(raw.alt, 120) || title,
        caption: cleanText(raw.caption, 180),
        credit: cleanText(raw.credit || raw.source, 90),
        note: cleanText(raw.note, 140),
      };
    }
    if (type === 'lanes') {
      const sharedRaw = raw.shared && typeof raw.shared === 'object' ? raw.shared : null;
      const shared = sharedRaw ? {
        label: cleanText(sharedRaw.label, 30) || '共享',
        items: (Array.isArray(sharedRaw.items) ? sharedRaw.items : [sharedRaw.items])
          .slice(0, 8).map((item) => cleanText(item, 60)).filter(Boolean),
      } : null;
      const lanes = [];
      for (const rawLane of arrayOf(raw.lanes).slice(0, 4)) {
        if (!rawLane || typeof rawLane !== 'object') continue;
        const cells = [];
        for (const rawCell of arrayOf(rawLane.cells).slice(0, 6)) {
          if (!rawCell || typeof rawCell !== 'object') continue;
          const label = cleanText(rawCell.label, 40);
          if (!label) continue;
          cells.push({
            label,
            sub: cleanText(rawCell.sub, 60),
            tone: VISUAL_TONES.includes(rawCell.tone) ? rawCell.tone : '',
          });
        }
        const laneLabel = cleanText(rawLane.label, 30);
        if (!laneLabel && !cells.length) continue;
        lanes.push({
          label: laneLabel || '单元 ' + (lanes.length + 1),
          meta: cleanText(rawLane.meta, 40),
          cells,
          footer: cleanText(rawLane.footer, 60),
        });
      }
      if (!shared && !lanes.length) return null;
      return {
        type: 'lanes', title, lead, shared, lanes,
        caption: cleanText(raw.caption, 180),
        note: cleanText(raw.note, 160),
      };
    }
    if (type === 'custom') {
      const width = Math.max(160, Math.min(720, finiteNumber(raw.width) || 360));
      const height = Math.max(100, Math.min(720, finiteNumber(raw.height) || 220));
      const shapes = [];
      const coord = (value, max) => {
        const number = finiteNumber(value);
        return Number.isFinite(number) ? Math.max(-40, Math.min(max + 40, number)) : 0;
      };
      for (const rawShape of arrayOf(raw.shapes).slice(0, 60)) {
        if (!rawShape || typeof rawShape !== 'object') continue;
        const kind = String(rawShape.kind || rawShape.type || '').toLowerCase();
        const tone = tonePick(rawShape.tone, 'a');
        if (kind === 'box' || kind === 'rect' || kind === 'ellipse') {
          const isEllipse = kind === 'ellipse';
          shapes.push({
            kind: isEllipse ? 'ellipse' : 'box', tone,
            x: coord(rawShape.x, width), y: coord(rawShape.y, height),
            w: Math.max(8, coord(rawShape.w || rawShape.width, width)), h: Math.max(8, coord(rawShape.h || rawShape.height, height)),
            label: cleanText(rawShape.label, 40), sub: cleanText(rawShape.sub, 60),
          });
          continue;
        }
        if (kind === 'arrow' || kind === 'line') {
          const from = arrayOf(rawShape.from), to = arrayOf(rawShape.to);
          if (from.length < 2 || to.length < 2) continue;
          shapes.push({
            kind, tone, dashed: Boolean(rawShape.dashed),
            x1: coord(from[0], width), y1: coord(from[1], height),
            x2: coord(to[0], width), y2: coord(to[1], height),
            bend: finiteNumber(rawShape.bend) || 0,
            label: cleanText(rawShape.label, 40),
          });
          continue;
        }
        if (kind === 'text' || kind === 'label') {
          const text = cleanText(rawShape.text || rawShape.label, 80);
          if (!text) continue;
          shapes.push({
            kind: 'text', tone, text,
            x: coord(rawShape.x, width), y: coord(rawShape.y, height),
            size: boundedInt(rawShape.size, 8, 28, 12),
            anchor: rawShape.anchor === 'middle' || rawShape.anchor === 'end' ? rawShape.anchor : 'start',
          });
        }
      }
      if (!shapes.length) return null;
      return {
        type: 'custom', title, lead, width, height, shapes,
        caption: cleanText(raw.caption, 180),
        note: cleanText(raw.note, 140),
      };
    }
    if (type === 'html') {
      const html = String(raw.html == null ? '' : raw.html).slice(0, 40000);
      if (html.trim().length < 20) return null;
      return {
        type: 'html', title, lead, html,
        height: boundedInt(raw.height, 200, 900, 380),
        caption: cleanText(raw.caption, 180),
        note: cleanText(raw.note, 140),
      };
    }
    return null;
  }
  function timelineActiveRows(track, at, max) {
    const time = Math.max(0, Math.min(max, at));
    return track.rows.map(row => {
      const active = row.segments.find(seg => time >= seg.from && (time < seg.to));
      if (active) return { label: row.label, text: active.label, tone: active.tone };
      return { label: row.label, text: time === max ? '时间轴结束' : '未标注', tone: 'idle' };
    });
  }
  function layoutTimelineMarkers(markers, max, width = 500) {
    const sorted = [];
    const seen = new Set();
    for (const marker of (Array.isArray(markers) ? markers : [])) {
      const at = Number(marker && marker.at);
      const label = cleanText(marker && marker.label, 24);
      if (!Number.isFinite(at) || at < 0 || at > max || !label) continue;
      const key = at + '\u0001' + label;
      if (seen.has(key)) continue;
      seen.add(key);
      sorted.push({ at, label });
    }
    sorted.sort((a, b) => a.at - b.at || a.label.localeCompare(b.label));
    // 根据实际可用像素分层，两端的标签保持在轨道内。
    const ends = [];
    return sorted.map(marker => {
      const size = Math.min(width, 24 + Array.from(marker.label).reduce((n, ch) => n + (ch.charCodeAt(0) > 127 ? 13 : 8), 0));
      const left = Math.max(0, Math.min(width - size, marker.at / max * width - size / 2));
      let level = 0;
      while (level < ends.length && left < ends[level] + 6) level++;
      ends[level] = left + size;
      return { ...marker, level, left, size };
    });
  }
  function sharedTimelineMarkers(tracks) {
    if (!Array.isArray(tracks) || !tracks.length || tracks.some(track => !track.markers.length)) return [];
    const signature = track => track.markers.map(marker => marker.at + '\u0001' + marker.label).sort().join('\u0002');
    const first = signature(tracks[0]);
    return tracks.every(track => signature(track) === first) ? tracks[0].markers : [];
  }
  function TimelineMarkerRail(props) {
    const [ref, width] = useChartWidth(500);
    const placed = layoutTimelineMarkers(props.markers, props.max, width);
    if (!placed.length) return null;
    const levels = Math.max(...placed.map(marker => marker.level)) + 1;
    return h('div', {
      ref, className: 'csl-tl-marker-rail' + (props.shared ? ' is-shared' : ''), style: { height: (levels * 24) + 'px' },
      role: 'group', 'aria-label': '时间点标注',
    }, placed.map((marker, index) => {
      return h('button', {
        key: index, type: 'button', className: 'csl-tl-marker-label', title: marker.label,
        onClick: () => props.jump(marker.at),
        style: { left: marker.left + 'px', width: marker.size + 'px', top: (marker.level * 24) + 'px' },
      }, renderRich(marker.label, 'tlmarkerlabel' + index));
    }));
  }
  function compactNumber(value) {
    return String(Number(Number(value).toPrecision(10)));
  }
  function VisualHeader(props) {
    const visual = props.visual;
    const badges = {
      studio:'学科实验室', experiment:'参数实验', state:'状态转换', simulation:'逐步推演', scheduler:'调度实验', paging:'页面置换',
      timeline: '可拖动时间轴', flow: '点击流程图', compare: '对比表', lab: '可拖动参数实验',
      matrix: '矩阵观察窗', plot: '函数曲线 · 移动读数', memory: '地址空间地图',
      tree: '层级结构', sequence: '交互时序', code: '逐行讲解', image: '原图 · 可点',
      custom: '手绘图解', html: '自定义 HTML', lanes: '共享 / 私有分层',
    };
    return h('header', { className: 'csl-visual-head' },
      h('div', { className: 'csl-visual-badge' }, badges[visual.type] || '图解'),
      h('h3', { className: 'csl-visual-title' }, renderRich(visual.title || '', 'visualtitle')),
      visual.lead ? h('p', { className: 'csl-visual-lead' }, renderRich(visual.lead, 'visuallead')) : null);
  }
  function formatTimelineClock(value) {
    if (!Number.isFinite(value)) return '0';
    if (Math.abs(value - Math.round(value)) < 1e-4) return String(Math.round(value));
    return String(Number(value.toFixed(2)));
  }
  function shortTimelineLabel(label, widthPct) {
    const text = String(label || '').trim();
    if (!text || widthPct >= 11) return text;
    if (/空闲|idle/i.test(text)) return '空闲';
    if (/等待|wait/i.test(text)) return '等';
    if (/等磁盘|I\/O|IO/i.test(text)) return 'I/O';
    if (/^CPU\s*忙$/i.test(text)) return '忙';
    if (/^CPU\s+(.+)$/i.test(text)) return text.replace(/^CPU\s+/i, '');
    if (widthPct < 7 && text.length > 3) return text.slice(0, 2);
    return text;
  }
  function TimelineVisual(props) {
    const visual = props.visual;
    const [rawTime, setTime] = useState(visual.start);
    const time = Math.max(0, Math.min(visual.max, Number.isFinite(rawTime) ? rawTime : visual.start));
    const staticModel = useMemo(() => {
      const events = new Set([0, visual.max]);
      const presentTones = [];
      const toneNames = { compute: 'CPU 计算', io: '输入 / 输出', wait: '等待', system: '系统', done: '完成', idle: '空闲' };
      let hasSeries = false;
      for (const track of visual.tracks) {
        for (const marker of track.markers) events.add(marker.at);
        for (const row of track.rows) {
          for (const seg of row.segments) {
            events.add(seg.from);
            events.add(seg.to);
            if (seg.series) hasSeries = true;
            if (toneNames[seg.tone] && !presentTones.includes(seg.tone)) presentTones.push(seg.tone);
          }
        }
      }
      return {
        ordered: [...events].sort((a, b) => a - b),
        ticks: [0, 0.25, 0.5, 0.75, 1].map((part) => visual.max * part),
        toneNames,
        presentTones,
        hasSeries,
        sharedMarkers: sharedTimelineMarkers(visual.tracks),
      };
    }, [visual]);
    const { ordered, ticks, toneNames, presentTones, hasSeries, sharedMarkers } = staticModel;
    const prev = ordered.filter(t => t < time - 1e-6).at(-1);
    const next = ordered.find(t => t > time + 1e-6);
    const fmt = compactNumber;
    const pct = visual.max > 0 ? (time / visual.max * 100) : 0;
    const legend = !hasSeries && presentTones.length > 1
      ? h('div', { className: 'csl-tl-legend', 'aria-label': '时间轴颜色图例' }, presentTones.map(tone =>
          h('span', { key: tone, className: 'csl-tl-legend-item' },
            h('i', { className: 'csl-tl-legend-dot tone-' + tone, 'aria-hidden': true }), toneNames[tone])))
      : null;
    const sharedRail = sharedMarkers.length ? h(TimelineMarkerRail, { markers: sharedMarkers, jump: setTime, max: visual.max, shared: true }) : null;
    const trackNodes = visual.tracks.map((track, ti) => {
      const rows = track.rows.map((row, ri) => {
        const segments = row.segments.map((seg, si) => {
          const active = time >= seg.from && (time < seg.to);
          const widthPct = (seg.to - seg.from) / visual.max * 100;
          const style = { left: (seg.from / visual.max * 100) + '%', width: widthPct + '%' };
          const displayLabel = shortTimelineLabel(seg.label, widthPct);
          return h('div', {
            key: si,
            'data-series': seg.tone === 'compute' ? seg.series : '',
            className: 'csl-tl-seg tone-' + seg.tone + (active ? ' is-active' : '') + (widthPct < 10 ? ' is-narrow' : ''),
            style,
            title: fmt(seg.from) + '–' + fmt(seg.to) + ' ' + visual.unit + ' · ' + seg.label,
          }, h('span', null, renderRich(displayLabel, 'tlseg' + ti + '-' + ri + '-' + si)));
        });
        return h('div', { key: ri, className: 'csl-tl-row' },
          h('span', { className: 'csl-tl-rowlabel', title: row.label }, row.label),
          h('div', { className: 'csl-tl-lane' }, ...segments));
      });
      // 统一覆盖层：红虚线事件标记与白色时间游标一次贯穿整组轨道，消除逐行断层和虚线错位。
      const overlayMarkers = track.markers.map((marker, mi) => h('span', {
        key: 'marker' + mi,
        className: 'csl-tl-marker-line',
        style: { left: (marker.at / visual.max * 100) + '%' },
      }));
      const overlay = h('div', { className: 'csl-tl-overlay', 'aria-hidden': true },
        ...overlayMarkers,
        h('span', { className: 'csl-tl-cursor-line', style: { left: pct + '%' }, 'data-timeline-cursor': 'true' }));
      return h('div', { key: ti, className: 'csl-tl-track' },
        h('div', { className: 'csl-tl-track-head' },
          h('span', { className: 'csl-tl-track-name' }, renderRich(track.name, 'tltrack' + ti)),
          track.total ? h('span', { className: 'csl-tl-total' + (/超期|逾期|错过|未满足/.test(track.total) ? ' is-late' : /满足期限|按时完成/.test(track.total) ? ' is-ontime' : '') }, renderRich(track.total, 'tltotal' + ti)) : null),
        sharedMarkers.length ? null : h(TimelineMarkerRail, { markers: track.markers, jump: setTime, max: visual.max }),
        h('div', { className: 'csl-tl-rows-wrap' }, ...rows, overlay));
    });
    const axis = h('div', { className: 'csl-tl-axis', 'aria-hidden': true }, ticks.map((tick, ti) =>
      h('span', { key: ti, style: { left: (tick / visual.max * 100) + '%' } }, fmt(tick))));
    const now = h('div', { className: 'csl-tl-now', 'aria-live': 'polite' }, visual.tracks.map((track, ti) =>
      h('div', { key: ti, className: 'csl-tl-status' },
        h('b', null, renderRich(track.name, 'tlnowname' + ti)),
        h('p', null, timelineActiveRows(track, time, visual.max).map((row, ri) =>
          h('span', { key: ri }, ri ? ' · ' : '', row.label + '：',
            h('strong', { className: 'tone-text-' + row.tone }, renderRich(row.text, 'tlrowtext' + ti + '-' + ri))))))));
    return h('section', { className: 'csl-visual csl-visual-timeline', 'data-visual': 'timeline', 'aria-label': visual.title || '交互时间轴' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-tl-tools' },
        h('div', { className: 'csl-tl-clock' }, h('b', { 'data-timeline-readout': 'true' }, formatTimelineClock(time)), h('span', null, '/ ' + fmt(visual.max) + ' ' + visual.unit)),
        h('span', { className: 'csl-tl-clockhint' }, visual.tracks.some(track => track.markers.length) ? '平滑拖动时间轴，或点击标注 / 逐事件跳转' : '平滑拖动观察任意时刻，方向键按步微调')),
      legend,
      h('div', { className: 'csl-tl-tracks' }, sharedRail, ...trackNodes, axis),
      h('div', { className: 'csl-tl-scrub' },
        h('div', { className: 'csl-tl-scrub-head' }, h('span', null, '模拟时钟'), h('span', null, '← 连续拖动 · 方向键步进 →')),
        h('input', {
          type: 'range',
          className: 'csl-tl-range',
          style: { '--csl-pct': pct.toFixed(3) + '%' },
          min: 0,
          max: visual.max,
          step: 'any',
          value: time,
          onKeyDown: event => {
            const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
            if (delta) {
              event.preventDefault();
              setTime(Math.max(0, Math.min(visual.max, Number(fmt(time + delta * visual.step)))));
            }
          },
          'aria-label': '模拟时钟，拖动观察：' + visual.title,
          'aria-valuetext': formatTimelineClock(time) + ' ' + visual.unit,
          'data-visual-control': 'timeline',
          onChange: event => {
            // 连续浮点位置：拖动时实时平滑跟随鼠标，不再强行四舍五入吸附到离散节点。
            const value = Number(event.currentTarget.value);
            if (Number.isFinite(value)) setTime(Math.max(0, Math.min(visual.max, value)));
          },
        })),
      h('div', { className: 'csl-tl-nav' },
        h('button', { type: 'button', className: 'csl-flow-btn', disabled: prev == null, onClick: () => setTime(prev) }, '上一事件'),
        h('button', { type: 'button', className: 'csl-flow-btn csl-tl-reset', onClick: () => setTime(visual.start) }, '复位'),
        h('button', { type: 'button', className: 'csl-flow-btn csl-tl-next', disabled: next == null, onClick: () => setTime(next) }, '下一事件')),
      now);
  }
  function FlowVisual(props) {
    const visual = props.visual;
    const [rawActive, setActive] = useState(0);
    const active = Math.max(0, Math.min(visual.nodes.length - 1, Number.isInteger(rawActive) ? rawActive : 0));
    const node = visual.nodes[active];
    const trackRef = useRef(null);
    useEffect(() => {
      const rail = trackRef.current;
      const item = rail?.querySelector('.is-active');
      if (item && rail.scrollWidth > rail.clientWidth) {
        rail.scrollLeft += item.getBoundingClientRect().left - rail.getBoundingClientRect().left + (item.offsetWidth - rail.clientWidth) / 2;
      }
    }, [active]);
    const track = [];
    visual.nodes.forEach((item, index) => {
      if (index) track.push(h('span', { key: 'arrow' + index, className: 'csl-flow-arrow', 'aria-hidden': true }, '→'));
      track.push(h('button', {
        key: 'node' + index, type: 'button', className: 'csl-flow-node' + (index === active ? ' is-active' : ''),
        'aria-pressed': index === active, 'data-flow-step': index, onClick: () => setActive(index),
      }, h('span', { className: 'csl-flow-num' }, String(index + 1)), h('span', null, renderRich(item.label, 'flownode' + index))));
    });
    return h('section', { className: 'csl-visual csl-visual-flow', 'data-visual': 'flow', 'aria-label': visual.title || '交互流程图' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-flow-track', ref: trackRef, role: 'group', 'aria-label': '流程步骤' }, ...track),
      h('div', { className: 'csl-flow-detail', role: 'region', 'aria-label': '当前步骤', 'aria-live': 'polite' },
        h('p', { className: 'csl-flow-detail-text' }, renderRich(node.detail, 'flowdetail'))),
      h('div', { className: 'csl-flow-foot' },
        h('span', { className: 'csl-flow-count' }, String(active + 1).padStart(2, '0') + ' / ' + String(visual.nodes.length).padStart(2, '0')),
        h('div', { className: 'csl-flow-nav' },
          h('button', { type: 'button', className: 'csl-flow-btn', disabled: active === 0, onClick: () => setActive(Math.max(0, active - 1)) }, '上一步'),
          h('button', { type: 'button', className: 'csl-flow-btn', disabled: active === visual.nodes.length - 1, onClick: () => setActive(Math.min(visual.nodes.length - 1, active + 1)) }, '下一步'))));
  }
  function CompareVisual(props) {
    const visual = props.visual;
    return h('section', { className: 'csl-visual csl-visual-compare', 'data-visual': 'compare', 'aria-label': visual.title || '对比表' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-cmp-scroll' },
        h('table', { className: 'csl-cmp-table' },
          h('thead', null, h('tr', null, visual.columns.map((column, ci) => h('th', { key: ci, scope: 'col' }, renderRich(column, 'cmphead' + ci))))),
          h('tbody', null, visual.rows.map((row, ri) => h('tr', { key: ri }, row.map((cell, ci) =>
            ci === 0 ? h('th', { key: ci, scope: 'row', className: 'csl-cmp-rowhead' }, renderRich(cell, 'cmpcell' + ri + '-' + ci)) : h('td', { key: ci }, renderRich(cell, 'cmpcell' + ri + '-' + ci)))))))),
      visual.note ? h('p', { className: 'csl-cmp-note' }, renderRich(visual.note, 'cmpnote')) : null);
  }
  /* 像素实验：合成场景 + 实时卷积。场景是确定性的（种子随机），同一围栏每次渲染一致。 */
  const LAB_W = 160;
  const LAB_H = 120;
  function labScene(seed) {
    const data = new Float64Array(LAB_W * LAB_H);
    let state = (seed % 2147483647 + 2147483647) % 2147483647 || 1;
    const rand = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
    for (let y = 0; y < LAB_H; y++) {
      for (let x = 0; x < LAB_W; x++) {
        let base;
        if (x < LAB_W / 2) {
          base = 45;
          if (x >= 14 && x < 66 && y >= 18 && y < 102) base = 160;
          if (x >= 26 && x < 54 && y >= 38 && y < 82) base = 35;
        } else {
          base = 200;
          const dx = x - 120; const dy = y - 60;
          const r = Math.sqrt(dx * dx + dy * dy);
          if (r < 26) base = 235;
          else if (r < 34) base = 85;
        }
        const u1 = Math.max(rand(), 1e-9); const u2 = rand();
        data[y * LAB_W + x] = base + Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2) * 26;
      }
    }
    return { w: LAB_W, h: LAB_H, data };
  }
  function labGaussTaps(sigma) {
    const radius = Math.min(6, Math.max(1, Math.round(sigma * 2)));
    const taps = [];
    let sum = 0;
    for (let i = -radius; i <= radius; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); taps.push(v); sum += v; }
    for (let i = 0; i < taps.length; i++) taps[i] /= sum;
    return { radius, taps };
  }
  function labGaussian(src, sigma) {
    const w = src.w; const h = src.h; const data = src.data;
    const kernel = labGaussTaps(sigma);
    const tmp = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -kernel.radius; k <= kernel.radius; k++) {
        acc += data[y * w + Math.min(w - 1, Math.max(0, x + k))] * kernel.taps[k + kernel.radius];
      }
      tmp[y * w + x] = acc;
    }
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -kernel.radius; k <= kernel.radius; k++) {
        acc += tmp[Math.min(h - 1, Math.max(0, y + k)) * w + x] * kernel.taps[k + kernel.radius];
      }
      out[y * w + x] = acc;
    }
    return out;
  }
  function labBilateral(src, sd, sr) {
    const w = src.w; const h = src.h; const data = src.data;
    const radius = Math.min(6, Math.max(1, Math.round(sd * 2)));
    const spatial = [];
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) spatial.push(Math.exp(-(dx * dx + dy * dy) / (2 * sd * sd)));
    const inv2sr = 1 / (2 * sr * sr);
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const center = data[y * w + x];
      let acc = 0; let norm = 0; let k = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const yy = Math.min(h - 1, Math.max(0, y + dy)) * w;
        for (let dx = -radius; dx <= radius; dx++) {
          const value = data[yy + Math.min(w - 1, Math.max(0, x + dx))];
          const d = value - center;
          const weight = spatial[k++] * Math.exp(-(d * d) * inv2sr);
          acc += value * weight; norm += weight;
        }
      }
      out[y * w + x] = norm > 0 ? acc / norm : center;
    }
    return out;
  }
  function labMedian(src, radius) {
    const w = src.w; const h = src.h; const data = src.data;
    const size = (2 * radius + 1) * (2 * radius + 1);
    const buf = new Float64Array(size);
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let k = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        buf[k++] = data[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
      }
      const sorted = Float64Array.prototype.slice.call(buf, 0, size).sort();
      out[y * w + x] = sorted[size >> 1];
    }
    return out;
  }
  function labBox(src, radius) {
    const w = src.w; const h = src.h; const data = src.data;
    const out = new Float64Array(w * h);
    const size = (2 * radius + 1) * (2 * radius + 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        acc += data[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
      }
      out[y * w + x] = acc / size;
    }
    return out;
  }
  function labSharpen(src, sigma, amount) {
    const blur = labGaussian(src, sigma);
    const out = new Float64Array(src.data.length);
    for (let p = 0; p < out.length; p++) out[p] = src.data[p] + amount * (src.data[p] - blur[p]);
    return out;
  }
  function labApply(panel, src, values) {
    const val = (param, fallback) => {
      if (!param) return fallback;
      if (param.id != null) { const number = Number(values[param.id]); return Number.isFinite(number) ? number : fallback; }
      return Number.isFinite(param.fixed) ? param.fixed : fallback;
    };
    if (panel.kind === 'gaussian') return labGaussian(src, Math.max(0.4, val(panel.sigma, 2)));
    if (panel.kind === 'bilateral') return labBilateral(src, Math.max(0.5, val(panel.sd, 3)), Math.max(2, val(panel.sr, 60)));
    if (panel.kind === 'median') return labMedian(src, panel.radius || 1);
    if (panel.kind === 'box') return labBox(src, panel.radius || 2);
    if (panel.kind === 'sharpen') return labSharpen(src, Math.max(0.4, val(panel.sigma, 1.2)), panel.amount == null ? 1 : panel.amount);
    return src.data;
  }
  function labFormatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return '—';
    return Number.isInteger(number) ? String(number) : String(Math.round(number * 100) / 100);
  }
  function LabVisual(props) {
    const visual = props.visual;
    const [values, setValues] = useState(() => {
      const initial = {};
      for (const control of visual.controls) initial[control.id] = control.value;
      return initial;
    });
    const scene = useRef(null);
    if (!scene.current) scene.current = labScene(visual.seed);
    const canvases = useRef([]);
    useEffect(() => {
      const src = scene.current;
      visual.panels.forEach((panel, index) => {
        const canvas = canvases.current[index];
        if (!canvas || !canvas.getContext) return;
        const out = labApply(panel, src, values);
        const ctx = canvas.getContext('2d');
        const img = ctx.createImageData(src.w, src.h);
        const px = img.data;
        for (let p = 0; p < out.length; p++) {
          const v = out[p] < 0 ? 0 : out[p] > 255 ? 255 : Math.round(out[p]);
          const o = p * 4;
          px[o] = v; px[o + 1] = v; px[o + 2] = v; px[o + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
      });
    }, [values, visual]);
    const weightValues = visual.weights ? visual.weights.neighbors.map(neighbor => {
      const sigma = Math.max(2, visual.weights.sigma.id != null ? Number(values[visual.weights.sigma.id]) : Number(visual.weights.sigma.fixed));
      const d = neighbor.gray - visual.weights.center;
      return Number.isFinite(sigma) ? Math.exp(-(d * d) / (2 * sigma * sigma)) : 0;
    }) : null;
  return h('div', { className: 'csl-visual csl-labv', 'data-visual': 'lab' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-labv-controls', role: 'group', 'aria-label': '实验参数' }, visual.controls.map(control => {
        const value = values[control.id];
        const readout = labFormatNumber(value) + (control.unit || '');
        return h('div', { key: control.id, className: 'csl-labv-control' },
          h('span', { className: 'csl-labv-clabel' }, renderRich(control.label, 'labcl' + control.id)),
          h('span', { className: 'csl-labv-cvalue' }, readout),
          h('input', {
            className: 'csl-labv-slider', type: 'range', min: String(control.min), max: String(control.max),
            step: Number.isInteger(control.step) && control.max - control.min <= 10 ? String(control.step) : 'any',
            value: String(value), 'aria-label': control.label, 'aria-valuetext': readout,
            onChange: event => setValues(prev => Object.assign({}, prev, { [control.id]: Number(event.target.value) })),
          }));
      })),
      h('div', { className: 'csl-labv-panels' }, visual.panels.map((panel, index) =>
        h('div', { key: index, className: 'csl-labv-panel' },
          h('canvas', {
            ref: el => { canvases.current[index] = el; }, className: 'csl-labv-canvas',
            width: scene.current.w, height: scene.current.h, role: 'img', 'aria-label': panel.label + '（由参数实时计算）',
          }),
          h('div', { className: 'csl-labv-plabel' }, panel.label)))),
      visual.weights ? h('div', { className: 'csl-labv-weights' },
        h('div', { className: 'csl-labv-whead' },
          h('span', null, visual.weights.label),
          h('span', null, '中心灰度 ' + visual.weights.center)),
        h('div', { className: 'csl-labv-bars' }, visual.weights.neighbors.map((neighbor, index) => {
          const weight = weightValues[index];
          return h('div', { key: index, className: 'csl-labv-bar' },
            h('span', { className: 'csl-labv-barval' }, weight.toFixed(4)),
            h('span', { className: 'csl-labv-barfill', style: { height: Math.max(2, Math.round(weight * 52)) + 'px' } }),
            h('span', { className: 'csl-labv-barnum' }, neighbor.label || String(neighbor.gray)));
        })),
        visual.weights.note ? h('div', { className: 'csl-labv-note' }, renderRich(visual.weights.note, 'labnote')) : null) : null);
  }
  function pictureSrc(ref) {
    const raw = String(ref || '').trim();
    if (!raw) return '';
    if (/^https:\/\//i.test(raw)) return raw;
    return figureSrc(raw);
  }

  // 函数图只接受白名单字符，再用调度场算法编译成后缀表达式；宁可少画一条线，也不 eval 模型给的字符串。
  const PLOT_FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
    exp: Math.exp, log: Math.log10, ln: Math.log, sqrt: Math.sqrt, abs: Math.abs,
    floor: Math.floor, ceil: Math.ceil, round: Math.round, sinc: x => x === 0 ? 1 : Math.sin(x)/x, sign: Math.sign, step: x => +(x >= 0),
  };
  function compilePlotExpr(expr, variables = ['x']) {
    const source = String(expr || '').trim();
    if (/\d\s+\d/.test(source)) return null;
    const clean = source.replace(/\s+/g, '');
    if (!clean || clean.length > 160 || !/^[0-9A-Za-z_+\-*/^().]+$/.test(clean)) return null;
    const tokens = clean.match(/\d+(?:\.\d+)?|\.\d+|[A-Za-z_][A-Za-z0-9_]*|\*\*|[-+*/^()]/g) || [];
    if (tokens.join('') !== clean) return null;
    const out = [];
    const ops = [];
    const precedence = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 3, 'u-': 3 };
    const pushOp = (op) => {
      while (ops.length) {
        const top = ops[ops.length - 1];
        if (top === '(') break;
        const topPrec = precedence[top];
        if (!topPrec) break;
        if (op === '^' ? topPrec > precedence[op] : topPrec >= precedence[op]) out.push(ops.pop());
        else break;
      }
      ops.push(op);
    };
    let expectValue = true;
    for (let index = 0; index < tokens.length; index += 1) {
      const token = tokens[index];
      if (/^\d/.test(token) || (token[0] === '.' && token.length > 1)) {
        if (!expectValue) return null;
        const value = Number(token);
        if (!Number.isFinite(value)) return null;
        out.push(value);
        expectValue = false;
        continue;
      }
      if (/^[A-Za-z_]/.test(token)) {
        if (!expectValue) return null;
        if (Object.hasOwn(PLOT_FUNCS, token) && tokens[index + 1] === '(') { ops.push(token); expectValue = true; continue; }
        if (variables.includes(token)) { out.push(token); expectValue = false; continue; }
        if (token === 'pi') { out.push(Math.PI); expectValue = false; continue; }
        if (token === 'e') { out.push(Math.E); expectValue = false; continue; }
        return null;
      }
      if (token === '(') { if (!expectValue) return null; ops.push('('); expectValue = true; continue; }
      if (token === ')') {
        if (expectValue) return null;
        while (ops.length && ops[ops.length - 1] !== '(') out.push(ops.pop());
        if (!ops.length) return null;
        ops.pop();
        if (ops.length && PLOT_FUNCS[ops[ops.length - 1]]) out.push(ops.pop());
        expectValue = false;
        continue;
      }
      if (token === '+' && expectValue) continue;
      if (expectValue && token !== '-') return null;
      if (token === '**') { pushOp('^'); expectValue = true; continue; }
      if (token === '-' && expectValue) { ops.push('u-'); continue; }
      if (precedence[token]) { pushOp(token); expectValue = true; continue; }
      return null;
    }
    while (ops.length) {
      const op = ops.pop();
      if (op === '(') return null;
      out.push(op);
    }
    if (expectValue || !out.length) return null;
    return (x, values) => {
      const stack = [];
      for (let index = 0; index < out.length; index += 1) {
        const token = out[index];
        if (typeof token === 'number') { stack.push(token); continue; }
        if (variables.includes(token)) { stack.push(values ? values[token] : x); continue; }
        if (token === 'u-') { stack.push(-stack.pop()); continue; }
        if (PLOT_FUNCS[token]) {
          const value = stack.pop();
          if (!Number.isFinite(value)) return NaN;
          const result = PLOT_FUNCS[token](value);
          if (!Number.isFinite(result)) return NaN;
          stack.push(result);
          continue;
        }
        const right = stack.pop();
        const left = stack.pop();
        if (left === undefined || right === undefined) return NaN;
        let result;
        if (token === '+') result = left + right;
        else if (token === '-') result = left - right;
        else if (token === '*') result = left * right;
        else if (token === '/') result = left / right;
        else if (token === '^') result = Math.pow(left, right);
        else return NaN;
        if (!Number.isFinite(result)) return NaN;
        stack.push(result);
      }
      return stack.length === 1 && Number.isFinite(stack[0]) ? stack[0] : NaN;
    };
  }
  function plotTicks(min, max, count) {
    const span = max - min;
    if (!(span > 0)) return [min];
    const rough = span / count;
    const magnitude = Math.pow(10, Math.floor(Math.log10(rough)));
    const normalized = rough / magnitude;
    const step = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
    const start = Math.ceil(min / step) * step;
    const ticks = [];
    for (let value = start; value <= max + step * 0.001 && ticks.length < 14; value += step) {
      ticks.push(Math.round(value / step) * step);
    }
    return ticks;
  }
  function plotTickText(value) {
    if (!Number.isFinite(value)) return '';
    const abs = Math.abs(value);
    if (abs !== 0 && (abs >= 100000 || abs < 0.001)) return value.toExponential(1);
    return String(Number(value.toPrecision(5)));
  }
  function MatrixVisual(props) {
    const visual = props.visual;
    return h('section', { className: 'csl-visual csl-visual-matrix', 'data-visual': 'matrix' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-mx-panels' }, visual.panels.map((panel, panelIndex) => {
        let min = Infinity;
        let max = -Infinity;
        panel.rows.forEach((row) => row.forEach((cell) => {
          const value = Number(cell);
          if (cell !== '' && Number.isFinite(value)) { min = Math.min(min, value); max = Math.max(max, value); }
        }));
        const heat = panel.heat && Number.isFinite(min) && max > min;
        const cols = panel.rows[0].length;
        return h('div', { key: panelIndex, className: 'csl-mx-panel' },
          panel.label ? h('div', { className: 'csl-mx-plabel' }, renderRich(panel.label, 'mxlabel' + panelIndex)) : null,
          h('div', { className: 'csl-mx-grid', style: { gridTemplateColumns: 'repeat(' + cols + ', minmax(38px, 1fr))' } },
            panel.rows.map((row, rowIndex) => row.map((cell, colIndex) => {
              const numeric = cell !== '' && Number.isFinite(Number(cell));
              const ratio = heat && numeric ? (Number(cell) - min) / (max - min) : 0;
              const inWindow = Boolean(panel.highlight)
                && rowIndex >= panel.highlight.row && rowIndex < panel.highlight.row + panel.highlight.h
                && colIndex >= panel.highlight.col && colIndex < panel.highlight.col + panel.highlight.w;
              const isHeader = rowIndex === 0;
              return h('span', {
                key: rowIndex + '-' + colIndex,
                className: 'csl-mx-cell' + (inWindow ? ' is-window' : '') + (isHeader ? ' is-head' : '') + (numeric ? ' is-num' : ''),
                style: heat && numeric ? { background: 'rgba(95,198,216,' + (0.05 + ratio * 0.42).toFixed(3) + ')' } : null,
                title: cell || undefined,
              }, cell || '·');
            }))),
          panel.highlight ? h('div', { className: 'csl-mx-windowlabel' },
            h('i', { 'aria-hidden': true }),
            panel.highlight.label || ('关注区域：第 ' + (panel.highlight.row + 1) + ' 行起、第 ' + (panel.highlight.col + 1) + ' 列起')) : null,
          panel.note ? h('div', { className: 'csl-mx-note' }, renderRich(panel.note, 'mxnote' + panelIndex)) : null);
      })),
      visual.output ? h('div', { className: 'csl-mx-output' },
        h('span', { className: 'csl-mx-output-label' }, visual.output.label),
        h('b', { className: 'csl-mx-output-value' }, visual.output.value || '—'),
        visual.output.note ? h('span', { className: 'csl-mx-output-note' }, visual.output.note) : null) : null,
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'mxbottom')) : null);
  }

  function useChartWidth(initial) {
    const ref = useRef(null);
    const [width, setWidth] = useState(initial);
    useEffect(() => {
      if (!ref.current || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        if (entry.contentRect.width > 0) setWidth(Math.round(entry.contentRect.width));
      });
      observer.observe(ref.current);
      return () => observer.disconnect();
    }, []);
    return [ref, width];
  }

  // 沿实际绘制的线段读数。区间外和多值位置不猜测唯一值。
  function samplePolyline(points, x) {
    let y = NaN;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = points[i - 1], [c, d] = points[i];
      if (x < Math.min(a, c) || x > Math.max(a, c)) continue;
      if (a === c && b !== d) return NaN;
      const value = x === a ? b : x === c ? d : b + (d - b) * ((x - a) / (c - a));
      if (Number.isFinite(y) && value !== y) return NaN;
      y = value;
    }
    return y;
  }

  function preparePlot(visual, width) {
    const PLOT_VIEW = { width: Math.max(275, width), height: width < 480 ? 248 : 318, left: 59, right: 25, top: 32, bottom: 49 };
    const plotWidth = PLOT_VIEW.width - PLOT_VIEW.left - PLOT_VIEW.right;
    const plotHeight = PLOT_VIEW.height - PLOT_VIEW.top - PLOT_VIEW.bottom;
    const compiled = visual.curves.map((curve) => ({
      curve,
      fn: curve.expr ? compilePlotExpr(curve.expr) : null,
    }));
    const xValues = [];
    visual.curves.forEach((curve) => curve.points.forEach((point) => xValues.push(point[0])));
    visual.markers.forEach((marker) => xValues.push(marker.x));
    let minX = visual.x.min;
    let maxX = visual.x.max;
    if (!(Number.isFinite(minX) && Number.isFinite(maxX) && maxX > minX)) {
      minX = xValues.length ? Math.min.apply(null, xValues) : 0;
      maxX = xValues.length ? Math.max.apply(null, xValues) : 10;
      if (!(maxX > minX)) maxX = minX + 1;
      const pad = (maxX - minX) * 0.04;
      minX -= pad;
      maxX += pad;
    }
    const samples = compiled.map((item) => {
      if (item.fn) {
        const points = [];
        for (let index = 0; index <= 260; index += 1) {
          const x = minX + ((maxX - minX) * index) / 260;
          points.push([x, item.fn(x)]);
        }
        return points;
      }
      return item.curve.points;
    });
    const yValues = [];
    samples.forEach((points) => points.forEach((point) => { if (Number.isFinite(point[1])) yValues.push(point[1]); }));
    visual.markers.forEach((marker) => yValues.push(marker.y));
    let minY = visual.y.min;
    let maxY = visual.y.max;
    if (!(Number.isFinite(minY) && Number.isFinite(maxY) && maxY > minY)) {
      if (!yValues.length) { minY = 0; maxY = 1; } else {
        minY = Math.min.apply(null, yValues);
        maxY = Math.max.apply(null, yValues);
        if (!(maxY > minY)) maxY = minY + 1;
        const pad = (maxY - minY) * 0.12;
        minY -= pad;
        maxY += pad;
      }
    }
    const mapX = (x) => PLOT_VIEW.left + ((x - minX) / (maxX - minX)) * plotWidth;
    const mapY = (y) => PLOT_VIEW.top + plotHeight - ((y - minY) / (maxY - minY)) * plotHeight;
    const xTicks = plotTicks(minX, maxX, Math.max(2, Math.floor(plotWidth / 78)));
    const yTicks = plotTicks(minY, maxY, 5);
    const gap = (maxY - minY) * 1.6;
    const paths = samples.map((points, curveIndex) => {
      let line = '';
      let previous = null;
      points.forEach((point) => {
        const y = point[1];
        if (!Number.isFinite(y)) { previous = null; return; }
        const px = mapX(point[0]);
        const py = mapY(y);
        if (previous == null || (compiled[curveIndex].fn && Math.abs(y - previous) > gap)) line += 'M' + px.toFixed(1) + ' ' + py.toFixed(1);
        else line += 'L' + px.toFixed(1) + ' ' + py.toFixed(1);
        previous = y;
      });
      return line;
    });
    return { PLOT_VIEW, compiled, samples, minX, maxX, minY, maxY, mapX, mapY, plotWidth, plotHeight, xTicks, yTicks, paths };
  }

  function PlotVisual(props) {
    const visual = props.visual;
    const [ref, width] = useChartWidth(680);
    const model = useMemo(() => preparePlot(visual, width), [visual, width]);
    const { PLOT_VIEW, compiled, samples, minX, maxX, minY, maxY, mapX, mapY, plotWidth, plotHeight, xTicks, yTicks, paths } = model;
    const [selected, setCursor] = useState(null);
    const cursor = !visual.readout ? null : Math.min(maxX, Math.max(minX, selected ?? (minX + maxX) / 2));
    const readouts = cursor == null ? [] : compiled.map((item, index) => {
      let y = NaN;
      if (item.fn) y = item.fn(cursor);
      else y = samplePolyline(samples[index], cursor);
      return { label: visual.curves[index].label, tone: visual.curves[index].tone, y };
    });
    const move = (event) => {
      const rect = event.currentTarget.getBoundingClientRect();
      if (!rect.width) return;
      const local = ((event.clientX - rect.left) / rect.width) * PLOT_VIEW.width;
      const ratio = Math.max(0, Math.min(1, (local - PLOT_VIEW.left) / plotWidth));
      setCursor(minX + ratio * (maxX - minX));
    };
    const svg = h('svg', {
      viewBox: '0 0 ' + PLOT_VIEW.width + ' ' + PLOT_VIEW.height,
      className: 'csl-plot-svg', role: 'img', 'aria-label': visual.title,
      onPointerMove: visual.readout ? move : undefined, onPointerDown: visual.readout ? move : undefined,
    },
    h('rect', { x: PLOT_VIEW.left, y: PLOT_VIEW.top, width: plotWidth, height: plotHeight, className: 'csl-plot-bg', rx: 8 }),
    yTicks.map((tick, index) => h('g', { key: 'y' + index },
      h('line', { x1: PLOT_VIEW.left, x2: PLOT_VIEW.width - PLOT_VIEW.right, y1: mapY(tick), y2: mapY(tick), className: 'csl-plot-grid' }),
      h('text', { x: PLOT_VIEW.left - 9, y: mapY(tick) + 3.5, className: 'csl-plot-tick', textAnchor: 'end' }, plotTickText(tick)))),
    xTicks.map((tick, index) => h('text', { key: 'x' + index, x: mapX(tick), y: PLOT_VIEW.height - PLOT_VIEW.bottom + 17, className: 'csl-plot-tick', textAnchor: 'middle' }, plotTickText(tick))),
    h('line', { x1: PLOT_VIEW.left, x2: PLOT_VIEW.width - PLOT_VIEW.right, y1: mapY(Math.max(minY, Math.min(maxY, 0))), y2: mapY(Math.max(minY, Math.min(maxY, 0))), className: 'csl-plot-axis' }),
    h('line', { x1: mapX(Math.max(minX, Math.min(maxX, 0))), x2: mapX(Math.max(minX, Math.min(maxX, 0))), y1: PLOT_VIEW.top, y2: PLOT_VIEW.height - PLOT_VIEW.bottom, className: 'csl-plot-axis' }),
    h('text', { x: PLOT_VIEW.width - PLOT_VIEW.right, y: PLOT_VIEW.height - 6, className: 'csl-plot-axislabel', textAnchor: 'end' }, visual.x.label),
    h('text', { x: PLOT_VIEW.left, y: 18, className: 'csl-plot-axislabel' }, visual.y.label),
    h('svg', { x: PLOT_VIEW.left, y: PLOT_VIEW.top, width: plotWidth, height: plotHeight, overflow: 'hidden',
      viewBox: [PLOT_VIEW.left, PLOT_VIEW.top, plotWidth, plotHeight].join(' ') },
    paths.map((line, index) => line ? h('path', {
      key: 'line' + index, d: line,
      className: 'csl-plot-line tone-' + visual.curves[index].tone + (visual.curves[index].dashed ? ' is-dashed' : ''),
    }) : null)),
    visual.markers.filter(m => m.x >= minX && m.x <= maxX && m.y >= minY && m.y <= maxY).map((marker, index) => h('g', { key: 'marker' + index },
      h('circle', { cx: mapX(marker.x), cy: mapY(marker.y), r: 4.2, className: 'csl-plot-dot' }),
      marker.label ? h('text', { x: mapX(marker.x) + (mapX(marker.x) > width / 2 ? -7 : 7), textAnchor: mapX(marker.x) > width / 2 ? 'end' : 'start', y: Math.max(PLOT_VIEW.top + 12, mapY(marker.y) - 6), className: 'csl-plot-marklabel' }, marker.label) : null)),
    cursor == null ? null : h('g', { className: 'csl-plot-cursor' },
      h('line', { x1: mapX(cursor), x2: mapX(cursor), y1: PLOT_VIEW.top, y2: PLOT_VIEW.height - PLOT_VIEW.bottom }),
      readouts.map((readout, index) => readout.y >= minY && readout.y <= maxY ? h('circle', {
        key: 'c' + index, cx: mapX(cursor), cy: mapY(readout.y), r: 3.6, className: 'csl-plot-cursor-dot tone-' + readout.tone,
      }) : null)));
    const legend = h('div', { className: 'csl-plot-legend' }, visual.curves.map((curve, index) => h('span', { key: index, className: 'csl-plot-legend-item' },
      h('i', { className: 'tone-' + curve.tone + (curve.dashed ? ' is-dashed' : '') }),
      curve.label)));
    let readoutNode = null;
    if (visual.readout) {
      const items = readouts.map((readout, index) => h('span', { key: index, className: 'csl-plot-readout-item' },
        h('i', { className: 'tone-' + readout.tone }),
        readout.label + ' = ' + (Number.isFinite(readout.y) ? plotTickText(readout.y) : '—')));
      readoutNode = h('div', { className: 'csl-plot-readout' },
        h('span', { className: 'csl-plot-readout-x' }, 'x = ' + plotTickText(cursor)),
        items);
    }
    return h('section', { className: 'csl-visual csl-visual-plot', 'data-visual': 'plot' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-plot', ref }, svg, legend,
        visual.readout ? h('input', { className: 'csl-plot-slider', type: 'range', min: minX, max: maxX,
          step: (maxX - minX) / 400, value: cursor, 'aria-label': '调整横坐标 ' + visual.x.label,
          onChange: e => setCursor(Number(e.currentTarget.value)) }) : null, readoutNode),
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'plotbottom')) : null);
  }
  function MemoryVisual(props) {
    const visual = props.visual;
    return h('section', { className: 'csl-visual csl-visual-memory', 'data-visual': 'memory' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-mem' },
        h('div', { className: 'csl-mem-hint' }, h('span', null, '低地址'), h('span', null, visual.unit || '按区段顺序'), h('span', null, '高地址')),
        h('div', { className: 'csl-mem-map' }, visual.blocks.map((block, index) => h('div', {
          key: index, className: 'csl-mem-row', style: { flexGrow: block.size },
        },
        h('div', { className: 'csl-mem-addr' }, block.from || ''),
        h('div', { className: 'csl-mem-block tone-' + block.tone },
          h('span', { className: 'csl-mem-label' }, block.label),
          block.note ? h('small', { className: 'csl-mem-note' }, block.note) : null),
        h('div', { className: 'csl-mem-addr is-end' }, block.to || '')))),
        visual.note ? h('div', { className: 'csl-mem-foot' }, renderRich(visual.note, 'membottom')) : null));
  }
  function TreeVisual(props) {
    const visual = props.visual;
    const index = new Map();
    visual.nodes.forEach((node) => index.set(node.id, node));
    const children = new Map();
    visual.nodes.forEach((node) => {
      const parent = node.parent && index.has(node.parent) ? node.parent : '';
      if (!children.has(parent)) children.set(parent, []);
      children.get(parent).push(node);
    });
    const roots = children.get('') || [];
    if (!roots.length) return null;
    const positions = new Map();
    let leaf = 0;
    let maxDepth = 0;
    const walk = (node, depth) => {
      maxDepth = Math.max(maxDepth, depth);
      const kids = children.get(node.id) || [];
      const xs = kids.map((kid) => walk(kid, depth + 1));
      const x = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : leaf++;
      positions.set(node.id, { x, depth });
      return x;
    };
    roots.forEach((root) => walk(root, 0));
    const columns = Math.max(leaf, 1);
    const COL = 152;
    const ROW = 100;
    const NODE_W = 132;
    const NODE_H = 48;
    const width = Math.max(columns * COL, 320);
    const height = (maxDepth + 1) * ROW + 8;
    const pathPairs = new Set();
    for (let i = 0; i < visual.path.length - 1; i += 1) pathPairs.add(visual.path[i] + '>' + visual.path[i + 1]);
    const pathNodes = new Set(visual.path);
    const edges = [];
    visual.nodes.forEach((node) => {
      if (!node.parent || !positions.has(node.parent) || !positions.has(node.id)) return;
      const from = positions.get(node.parent);
      const to = positions.get(node.id);
      const x1 = from.x * COL + COL / 2;
      const y1 = from.depth * ROW + 14 + NODE_H;
      const x2 = to.x * COL + COL / 2;
      const y2 = to.depth * ROW + 14;
      const mid = (y1 + y2) / 2;
      const onPath = pathPairs.has(node.parent + '>' + node.id);
      edges.push(h('path', {
        key: 'edge-' + node.id, d: 'M' + x1 + ' ' + y1 + 'C' + x1 + ' ' + mid + ',' + x2 + ' ' + mid + ',' + x2 + ' ' + y2,
        className: 'csl-tree-edge' + (onPath ? ' is-path' : ''),
      }));
    });
    return h('section', { className: 'csl-visual csl-visual-tree', 'data-visual': 'tree' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-tree-scroll' },
        h('svg', {
          className: 'csl-tree-svg', viewBox: '0 0 ' + width + ' ' + height,
          style: { minWidth: Math.min(width, 720) + 'px', height: 'auto' }, role: 'img', 'aria-label': visual.title,
        },
        edges,
        visual.nodes.map((node) => {
          const pos = positions.get(node.id);
          if (!pos) return null;
          const x = pos.x * COL + COL / 2 - NODE_W / 2;
          const y = pos.depth * ROW + 14;
          const onPath = pathNodes.has(node.id);
          return h('g', { key: 'node-' + node.id, className: 'csl-tree-node tone-' + node.tone + (onPath ? ' is-path' : '') },
            h('rect', { x, y, width: NODE_W, height: NODE_H, rx: 10, className: 'csl-tree-box' }),
            h('foreignObject', { x, y, width: NODE_W, height: NODE_H },
              h('div', { className: 'csl-tree-label' },
                h('span', { className: 'csl-tree-name' }, node.label),
                node.note ? h('small', null, node.note) : null)));
        })),
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'treebottom')) : null));
  }
  function SequenceVisual(props) {
    const visual = props.visual;
    const [active, setActive] = useState(0);
    const count = visual.actors.length;
    const width = 100 / count;
    const center = (index) => (index + 0.5) * width;
    const current = visual.messages[active] || null;
    return h('section', { className: 'csl-visual csl-visual-sequence', 'data-visual': 'sequence' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-sq' },
        h('div', { className: 'csl-sq-head' }, visual.actors.map((actor, index) => h('div', { key: index, className: 'csl-sq-actor' },
          h('b', null, actor.name), actor.sub ? h('span', null, actor.sub) : null))),
        h('div', { className: 'csl-sq-body', style: { height: (visual.messages.length * 56 + 20) + 'px' } },
          visual.actors.map((actor, index) => h('span', { key: 'life' + index, className: 'csl-sq-life', style: { left: center(index) + '%' } })),
          visual.messages.map((message, index) => {
            const fromX = center(message.from);
            const toX = center(message.to);
            const reverse = toX < fromX;
            const self = message.from === message.to;
            const left = self ? fromX : Math.min(fromX, toX);
            const span = self ? 3.2 : Math.max(Math.abs(toX - fromX), 4);
            return h('button', {
              key: index, type: 'button',
              className: 'csl-sq-msg' + (index === active ? ' is-active' : ''),
              onClick: () => setActive(index),
              'aria-pressed': index === active,
            },
            h('span', {
              className: 'csl-sq-line tone-' + message.tone + (reverse ? ' is-reverse' : '') + (message.dashed ? ' is-dashed' : '') + (self ? ' is-self' : ''),
              style: { left: left + '%', width: span + '%' },
            }),
            h('span', { className: 'csl-sq-label', style: { left: (self ? fromX + 3 : (fromX + toX) / 2) + '%' } }, message.label));
          })),
        current && current.detail ? h('div', { className: 'csl-sq-detail' },
          h('span', { className: 'csl-sq-detail-step' }, '第 ' + (active + 1) + ' 步'),
          h('b', null, visual.actors[current.from].name + ' → ' + visual.actors[current.to].name),
          h('p', null, renderRich(current.detail, 'sqdetail' + active))) : null,
        h('div', { className: 'csl-sq-hint' }, '点任意一条消息，看它具体带什么信息')),
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'sqbottom')) : null);
  }
  function CodeVisual(props) {
    const visual = props.visual;
    const [step, setStep] = useState(-1);
    const noteByLine = {};
    visual.notes.forEach((note) => { noteByLine[note.n] = note; });
    const activeStep = step >= 0 && visual.steps[step] ? visual.steps[step] : null;
    const highlighted = activeStep ? activeStep.lines : [];
    return h('section', { className: 'csl-visual csl-visual-code', 'data-visual': 'code' },
      h(VisualHeader, { visual }),
      visual.steps.length ? h('div', { className: 'csl-code-steps' }, visual.steps.map((item, index) => h('button', {
        key: index, type: 'button',
        className: 'csl-code-step' + (index === step ? ' is-active' : ''),
        onClick: () => setStep(index === step ? -1 : index),
      }, item.label))) : null,
      h('div', { className: 'csl-code' + (visual.lang ? ' lang-' + visual.lang.toLowerCase() : '') },
        visual.lines.map((line, index) => {
          const number = visual.start + index;
          const note = noteByLine[number];
          const isHot = highlighted.indexOf(number) >= 0;
          return h('div', { key: index, className: 'csl-code-line' + (isHot ? ' is-hot' : '') + (note ? ' has-note' : '') },
            h('span', { className: 'csl-code-no' }, number),
            h('code', null, line.replace(/\t/g, '  ') || ' '),
            note ? h('span', { className: 'csl-code-note tone-' + note.tone }, note.note) : null);
        })),
      activeStep ? h('div', { className: 'csl-code-explain' },
        h('b', null, '第 ' + activeStep.lines.join('、') + ' 行'),
        h('p', null, renderRich(activeStep.note, 'codeexplain' + step))) : null,
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'codebottom')) : null);
  }
  function ImageVisual(props) {
    const visual = props.visual;
    const [spot, setSpot] = useState(-1);
    const [split, setSplit] = useState(50);
    const [failed, setFailed] = useState('');
    const fail = (ref) => setFailed(ref);
    const single = !visual.compare;
    const singleSrc = pictureSrc(visual.ref || visual.src);
    const activeSpot = spot >= 0 ? visual.hotspots[spot] : null;
    return h('section', { className: 'csl-visual csl-visual-image', 'data-visual': 'image' },
      h(VisualHeader, { visual }),
      visual.compare ? h('div', { className: 'csl-img-compare' },
        h('div', { className: 'csl-img-compare-frame' },
          h('img', { src: pictureSrc(visual.compare.after), alt: visual.compare.afterLabel, loading: 'lazy', onError: () => fail(visual.compare.after) }),
          failed === visual.compare.after ? h('div', { className: 'csl-img-missing' }, '配图未找到：' + visual.compare.after) : null,
          h('img', {
            src: pictureSrc(visual.compare.before), alt: visual.compare.beforeLabel, loading: 'lazy',
            className: 'is-before', style: { clipPath: 'inset(0 ' + (100 - split) + '% 0 0)' },
            onError: () => fail(visual.compare.before),
          }),
          failed === visual.compare.before ? null : h('span', { className: 'csl-img-divider', style: { left: split + '%' } }),
          h('span', { className: 'csl-img-corner is-left' }, visual.compare.beforeLabel),
          h('span', { className: 'csl-img-corner is-right' }, visual.compare.afterLabel)),
        h('input', {
          className: 'csl-img-split', type: 'range', min: 0, max: 100, value: split,
          'aria-label': '拖动对比前后两张图',
          onChange: (event) => setSplit(Number(event.target.value)),
        })) : h('div', { className: 'csl-img-frame' },
        singleSrc ? h('img', { src: singleSrc, alt: visual.alt, loading: 'lazy', onError: () => fail(visual.ref) }) : h('div', { className: 'csl-img-missing' }, '配图引用无效：' + (visual.ref || visual.src || '空')),
        failed === visual.ref ? h('div', { className: 'csl-img-missing' }, '配图未找到：' + visual.ref) : null,
        visual.hotspots.map((hotspot, index) => h('button', {
          key: index, type: 'button', className: 'csl-img-hotspot' + (index === spot ? ' is-active' : ''),
          style: { left: hotspot.x + '%', top: hotspot.y + '%' },
          onClick: () => setSpot(index === spot ? -1 : index),
          title: hotspot.label,
        }, String(index + 1)))),
      activeSpot ? h('div', { className: 'csl-img-spotnote' },
        h('b', null, String(spot + 1) + ' · ' + activeSpot.label),
        h('p', null, renderRich(activeSpot.note, 'spotnote' + spot))) : null,
      visual.hotspots.length ? h('div', { className: 'csl-img-spothint' }, '图上的编号可以点：' + visual.hotspots.map((hotspot) => hotspot.label).join(' / ')) : null,
      visual.caption || visual.credit ? h('div', { className: 'csl-img-caption' },
        visual.caption ? h('span', null, renderRich(visual.caption, 'imgcap')) : null,
        visual.credit ? h('small', null, visual.credit) : null) : null,
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'imgbottom')) : null);
  }
  function CustomVisual(props) {
    const visual = props.visual;
    const markerId = useRef(null);
    if (!markerId.current) markerId.current = 'cslar' + Math.random().toString(36).slice(2, 9);
    const shapes = visual.shapes.map((shape, index) => {
      if (shape.kind === 'box') {
        return h('g', { key: index, className: 'csl-cu-shape tone-' + shape.tone },
          h('rect', { x: shape.x, y: shape.y, width: shape.w, height: shape.h, rx: 8, className: 'csl-cu-box' }),
          h('foreignObject', { x: shape.x, y: shape.y, width: shape.w, height: shape.h },
            h('div', { className: 'csl-cu-text' },
              h('span', null, shape.label || ''),
              shape.sub ? h('small', null, shape.sub) : null)));
      }
      if (shape.kind === 'ellipse') {
        return h('g', { key: index, className: 'csl-cu-shape tone-' + shape.tone },
          h('ellipse', { cx: shape.x + shape.w / 2, cy: shape.y + shape.h / 2, rx: shape.w / 2, ry: shape.h / 2, className: 'csl-cu-box' }),
          h('foreignObject', { x: shape.x, y: shape.y + shape.h / 2 - 16, width: shape.w, height: 36 },
            h('div', { className: 'csl-cu-text' }, h('span', null, shape.label || ''), shape.sub ? h('small', null, shape.sub) : null)));
      }
      if (shape.kind === 'arrow' || shape.kind === 'line') {
        const dx = shape.x2 - shape.x1;
        const dy = shape.y2 - shape.y1;
        const length = Math.hypot(dx, dy) || 1;
        const offset = (shape.bend || 0) * length * 0.4;
      const cx = (shape.x1 + shape.x2) / 2 + (-dy / length) * offset;
      const cy = (shape.y1 + shape.y2) / 2 + (dx / length) * offset;
      const d = offset ? 'M' + shape.x1 + ' ' + shape.y1 + 'Q' + cx + ' ' + cy + ' ' + shape.x2 + ' ' + shape.y2 : 'M' + shape.x1 + ' ' + shape.y1 + 'L' + shape.x2 + ' ' + shape.y2;
      const mx = 0.25 * shape.x1 + 0.5 * cx + 0.25 * shape.x2;
      const my = 0.25 * shape.y1 + 0.5 * cy + 0.25 * shape.y2;
      const side = offset === 0 ? -1 : (offset > 0 ? 1 : -1);
      const lx = mx + (-dy / length) * 13 * side;
      const ly = my + (dx / length) * 13 * side;
      return h('g', { key: index, className: 'csl-cu-shape tone-' + shape.tone },
        h('path', { d, className: 'csl-cu-line' + (shape.dashed ? ' is-dashed' : ''), markerEnd: shape.kind === 'arrow' ? 'url(#' + markerId.current + '-' + shape.tone + ')' : undefined }),
        shape.label ? h('text', {
          x: lx, y: ly + 4, className: 'csl-cu-arrowlabel', textAnchor: 'middle',
          style: { paintOrder: 'stroke', stroke: 'var(--csl-stroke-halo,#141a1e)', strokeWidth: 5, strokeLinejoin: 'round' },
        }, shape.label) : null);
      }
      if (shape.kind === 'text') {
        return h('text', {
          key: index, x: shape.x, y: shape.y, textAnchor: shape.anchor,
          className: 'csl-cu-label tone-' + shape.tone, style: { fontSize: shape.size + 'px' },
        }, shape.text);
      }
      return null;
    });
    return h('section', { className: 'csl-visual csl-visual-custom', 'data-visual': 'custom' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-cu-frame' },
        h('svg', {
          className: 'csl-cu-svg', viewBox: '0 0 ' + visual.width + ' ' + visual.height,
          role: 'img', 'aria-label': visual.title,
        },
        h('defs', null, VISUAL_TONE_KEYS.map((tone) => h('marker', {
          key: tone, id: markerId.current + '-' + tone, viewBox: '0 0 10 10', refX: 8.5, refY: 5,
          markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse',
        }, h('path', { d: 'M0 1 L9 5 L0 9 z', style: { fill: TONE_HEX[tone] } })))),
        shapes)),
      visual.caption ? h('div', { className: 'csl-img-caption' }, renderRich(visual.caption, 'cucap')) : null,
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'cubottom')) : null);
  }
  function HtmlVisual(props) {
    const visual = props.visual;
    const app = useAppearance();
    const isLight = app.resolvedTheme === 'light';
    const frameBg = app.transparentBg ? 'transparent' : (isLight ? '#f4f7fa' : '#12171a');
    const textFg = isLight ? '#1f242b' : '#ececec';
    const doc = '<!doctype html><html><head><meta charset="utf-8">'
      + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src data:; connect-src \'none\'">'
      + '<style>html,body{margin:0;height:100%;background:' + frameBg + ';color:' + textFg + ';color-scheme:' + (isLight ? 'light' : 'dark') + ';font:14px/1.6 "Noto Sans SC","Microsoft YaHei UI",system-ui,sans-serif}*{box-sizing:border-box}</style>'
      + '</head><body>' + visual.html + '</body></html>';
    return h('section', { className: 'csl-visual csl-visual-html', 'data-visual': 'html' },
      h(VisualHeader, { visual }),
      h('iframe', {
        className: 'csl-html-frame', title: visual.title, sandbox: 'allow-scripts',
        srcDoc: doc, style: { height: visual.height + 'px', background: frameBg },
      }),
      visual.caption ? h('div', { className: 'csl-img-caption' }, renderRich(visual.caption, 'htmlcap')) : null,
      visual.note ? h('p', { className: 'csl-visual-note' }, renderRich(visual.note, 'htmlbottom')) : null);
  }

  function LanesVisual(props) {
    const visual = props.visual;
    return h('section', { className: 'csl-visual csl-visual-lanes', 'data-visual': 'lanes', 'aria-label': visual.title || '分层结构图' },
      h(VisualHeader, { visual }),
      h('div', { className: 'csl-lanes-frame' },
        visual.shared ? h('div', { className: 'csl-lanes-shared' },
          h('strong', null, visual.shared.label),
          visual.shared.items.length ? h('div', { className: 'csl-lanes-shared-items' }, visual.shared.items.map((item, index) => h('span', { key: index }, renderRich(item, 'laneshare' + index)))) : null) : null,
        h('div', { className: 'csl-lanes-grid', style: { '--csl-lanes': String(Math.max(1, visual.lanes.length)) } },
          visual.lanes.map((lane, laneIndex) => h('div', { key: laneIndex, className: 'csl-lane' },
            h('div', { className: 'csl-lane-head' },
              h('strong', null, lane.label),
              lane.meta ? h('span', { className: 'csl-lane-meta' }, lane.meta) : null),
            h('div', { className: 'csl-lane-cells' }, lane.cells.map((cell, cellIndex) =>
              h('div', { key: cellIndex, className: 'csl-lane-cell' + (cell.tone ? ' tone-' + cell.tone : '') },
                h('span', { className: 'csl-lane-cell-label' }, cell.label),
                cell.sub ? h('span', { className: 'csl-lane-cell-sub' }, cell.sub) : null))),
            lane.footer ? h('div', { className: 'csl-lane-foot' }, lane.footer) : null)))),
      visual.caption ? h('p', { className: 'csl-cmp-note' }, renderRich(visual.caption, 'lanecap')) : null,
      visual.note ? h('p', { className: 'csl-cmp-note' }, renderRich(visual.note, 'lanenote')) : null);
  }

  const Interactive = createExperimentKit(React, {compile:compilePlotExpr,rich:renderRich,math:MathBlock,header:VisualHeader});

  // Keep the same mounted component and its current step when moving into the browser's top layer.
  function ZoomFrame({visual}) {
    const ref = useRef(null);
    const [wide,setWide] = useState(false);
    function toggle() {
      const box=ref.current;
      if (!box) return;
      if (typeof box.showPopover !== 'function') {
        if (document.fullscreenElement===box) document.exitFullscreen?.();
        else box.requestFullscreen?.();
        return;
      }
      if (wide) { box.hidePopover(); box.removeAttribute('popover'); }
      else { box.setAttribute('popover','manual'); box.showPopover(); }
      setWide(!wide);
    }
    useEffect(()=>{
      const box=ref.current;
      if (!box) return;
      const sync=()=>{ if (!box.hasAttribute('popover')) setWide(document.fullscreenElement===box); };
      const escape=event=>{
        if (event.key==='Escape' && box.hasAttribute('popover')) {
          box.hidePopover(); box.removeAttribute('popover'); setWide(false);
          box.querySelector('.csl-zoom-button')?.focus();
        }
      };
      document.addEventListener('fullscreenchange',sync);
      document.addEventListener('keydown',escape);
      return ()=>{document.removeEventListener('keydown',escape); document.removeEventListener('fullscreenchange',sync);};
    },[]);
    return h('div',{ref,className:'csl-zoom-frame'},
      h('button',{type:'button',className:'csl-zoom-button',onClick:toggle,'aria-pressed':wide,
        'aria-label':wide?'退出放大':'放大图解'},wide?'↙ 还原':'↗ 放大'),
      h(VisualBlock,{visual}));
  }

  const Studio = typeof studioKit === "function" && studioKit(React,{header:VisualHeader,compile:compilePlotExpr});
  function VisualBlock(props) {
    const visual = props.visual;
    if (!visual) return null;
    if (visual.type === "studio") return h(Studio,{visual,key:JSON.stringify(visual)});
    if (experimentTypes.includes(visual.type)) return h(Interactive,{visual});
    if (visual.type === 'invalid') return h('p', { role: 'status', className: 'csl-visual-note' }, visual.title + ' · ' + visual.lead);
    if (visual.type === 'timeline') return h(TimelineVisual, { visual });
    if (visual.type === 'lanes') return h(LanesVisual, { visual });
    if (visual.type === 'flow') return h(FlowVisual, { visual });
    if (visual.type === 'compare') return h(CompareVisual, { visual });
    if (visual.type === 'lab') return h(LabVisual, { visual });
    if (visual.type === 'matrix') return h(MatrixVisual, { visual });
    if (visual.type === 'plot') return h(PlotVisual, { visual });
    if (visual.type === 'memory') return h(MemoryVisual, { visual });
    if (visual.type === 'tree') return h(TreeVisual, { visual });
    if (visual.type === 'sequence') return h(SequenceVisual, { visual });
    if (visual.type === 'code') return h(CodeVisual, { visual });
    if (visual.type === 'image') return h(ImageVisual, { visual });
    if (visual.type === 'custom') return h(CustomVisual, { visual });
    if (visual.type === 'html') return h(HtmlVisual, { visual });
    return null;
  }

  function normalizeChallenge(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const title = cleanText(raw.title, 100);
    const context = String(raw.context || raw.background || '').trim().slice(0, 1200);
    const note = String(raw.note || raw.constraint || '').trim().slice(0, 500);
    let givens = null;
    if (Array.isArray(raw.givens)) {
      const items = raw.givens.map((g) => String(g == null ? '' : g).trim()).filter(Boolean).slice(0, 12);
      if (items.length) givens = { kind: 'list', items };
    } else if (raw.givens && typeof raw.givens === 'object') {
      const columns = Array.isArray(raw.givens.columns) ? raw.givens.columns.map((c) => cleanText(c, 32)).filter(Boolean).slice(0, 6) : [];
      const rows = Array.isArray(raw.givens.rows)
        ? raw.givens.rows.filter(Array.isArray).slice(0, 12).map((row) => columns.map((_, ci) => cleanText(row[ci], 80)))
        : [];
      if (columns.length >= 2 && rows.length) givens = { kind: 'table', columns, rows };
    }
    const questions = Array.isArray(raw.questions)
      ? raw.questions.map((q) => String(q == null ? '' : q).trim()).filter(Boolean).slice(0, 8)
      : (typeof raw.question === 'string' && raw.question.trim() ? [raw.question.trim()] : []);
    const hints = Array.isArray(raw.hints)
      ? raw.hints.map((x) => String(x == null ? '' : x).trim()).filter(Boolean).slice(0, 4)
      : (typeof raw.hint === 'string' && raw.hint.trim() ? [raw.hint.trim()] : []);
    const rawSteps = Array.isArray(raw.steps) ? raw.steps : (Array.isArray(raw.solution) ? raw.solution : []);
    const steps = rawSteps.map((step) => (typeof step === 'string'
      ? { text: step.trim(), math: '' }
      : { text: String((step && (step.text || step.label)) || '').trim(), math: String((step && step.math) || '').trim() })).filter((s) => s.text || s.math);
    const answer = String(raw.answer || raw.summary || (typeof raw.solution === 'string' ? raw.solution : '') || '').trim().slice(0, 1200);
    if (!title && !context && !givens && !questions.length && !steps.length && !answer) return null;
    return { title: title || '动手算一算', context, givens, note, questions, hints, steps, answer };
  }

  // 兼容旧版仅使用 expand + steps 的讲义：只把明确属于「算例参数/已知条件」且不含答案结论的第 1 步安全外显。
  function extractLegacyGivens(steps) {
    if (!Array.isArray(steps) || steps.length < 2) return { givensStep: null, restSteps: steps || [] };
    const first = steps[0];
    const text = String(first && first.text || '').trim();
    const looksLikeSetup = /^(?:算例参数|已知条件?|给定条件?|题目条件?|先固定假设|前提条件?|参数设定|条件)[：:（(]/.test(text);
    const leaksAnswer = /(?:答案|最终结果|完成于|提前了|超期|因此|所以|结论|等于\s*-?\d)/.test(text);
    if (looksLikeSetup && !leaksAnswer) {
      return { givensStep: first, restSteps: steps.slice(1) };
    }
    return { givensStep: null, restSteps: steps };
  }

  function ChallengeBlock(props) {
    const ch = props.challenge;
    const prefix = props.prefix || 'ch';
    if (!ch) return null;
    const stepList = ch.steps.length
      ? h('ol', { className: 'csl-steps', style: { marginTop: '8px' } }, ch.steps.map((step, si) =>
          h('li', { key: si, className: 'csl-step' },
            h('span', { className: 'csl-step-no', 'aria-hidden': true }, String(si + 1)),
            h('span', { className: 'csl-step-copy' },
              step.text ? h('span', { className: 'csl-step-text' }, renderRich(step.text, prefix + '-step-' + si)) : null,
              step.math ? h(MathBlock, { source: step.math, className: 'csl-step-math' }) : null))))
      : null;
    return h('section', { className: 'csl-challenge', 'data-challenge': 'true', 'aria-label': ch.title },
      h('div', { className: 'csl-ch-head' },
        h('span', { className: 'csl-ch-badge' }, '先思考 · 再展开'),
        h('h3', { className: 'csl-ch-title' }, renderRich(ch.title, prefix + '-title'))),
      ch.context ? h('p', { className: 'csl-ch-context' }, renderRich(ch.context, prefix + '-ctx')) : null,
      ch.givens && ch.givens.kind === 'table'
        ? h('div', { className: 'csl-ch-table-wrap' },
            h('table', { className: 'csl-ch-table' },
              h('thead', null, h('tr', null, ch.givens.columns.map((col, ci) => h('th', { key: ci }, renderRich(col, prefix + '-th-' + ci))))),
              h('tbody', null, ch.givens.rows.map((row, ri) => h('tr', { key: ri }, row.map((cell, ci) => h('td', { key: ci }, renderRich(cell, prefix + '-td-' + ri + '-' + ci))))))))
        : null,
      ch.givens && ch.givens.kind === 'list'
        ? h('ul', { className: 'csl-ch-givens-list' }, ch.givens.items.map((item, idx) => h('li', { key: idx }, renderRich(item, prefix + '-gv-' + idx))))
        : null,
      ch.note ? h('p', { className: 'csl-ch-note' }, renderRich(ch.note, prefix + '-note')) : null,
      ch.questions.length ? h('div', { className: 'csl-ch-qbox' },
        h('p', { className: 'csl-ch-qhead' }, '请尝试回答：'),
        h('ol', { className: 'csl-ch-questions' }, ch.questions.map((q, qi) => h('li', { key: qi }, renderRich(q, prefix + '-q-' + qi))))) : null,
      h('div', { className: 'csl-ch-tiers' },
        ch.hints.length ? h('details', { className: 'csl-ch-tier', 'data-challenge-tier': 'hints' },
          h('summary', null,
            h('span', null, h('span', { className: 'csl-ch-tier-caret', 'aria-hidden': true }, '▶'), '查看提示'),
            h('span', { className: 'csl-ch-tier-meta' }, ch.hints.length > 1 ? '分级提示 · 共 ' + ch.hints.length + ' 级' : '思考方向')),
          h('div', { className: 'csl-ch-tier-body' },
            h('p', { className: 'csl-ch-hint' }, h('strong', null, '提示 1（思考方向）：'), renderRich(ch.hints[0], prefix + '-h0')),
            ch.hints.slice(1).map((hint, hi) => h('details', { key: hi, className: 'csl-ch-subhint' },
              h('summary', null, '▶ 查看提示 ' + (hi + 2) + '（关键公式 / 关键步骤）'),
              h('p', null, renderRich(hint, prefix + '-h' + (hi + 1))))))) : null,
        stepList ? h('details', { className: 'csl-ch-tier', 'data-challenge-tier': 'steps' },
          h('summary', null,
            h('span', null, h('span', { className: 'csl-ch-tier-caret', 'aria-hidden': true }, '▶'), '查看详细解题过程'),
            h('span', { className: 'csl-ch-tier-meta' }, ch.steps.length + ' 步')),
          h('div', { className: 'csl-ch-tier-body' }, stepList)) : null,
        ch.answer ? h('details', { className: 'csl-ch-tier', 'data-challenge-tier': 'answer' },
          h('summary', null,
            h('span', null, h('span', { className: 'csl-ch-tier-caret', 'aria-hidden': true }, '▶'), '查看最终答案'),
            h('span', { className: 'csl-ch-tier-meta' }, '结论与核对')),
          h('div', { className: 'csl-ch-tier-body' },
            h('p', { className: 'csl-ch-answer' }, renderRich(ch.answer, prefix + '-ans')))) : null));
  }

  // ==================== v3.25 可视化批改、错题重现与图解、进度仪表盘、继续学习与更新提醒 ====================

  const UPDATE_STATE = { loaded: false, promise: null, data: null };
  function getClientVersion() {
    return typeof PKG_VERSION === 'string' && PKG_VERSION ? PKG_VERSION : '4.0.1';
  }
  function fetchUpdateStatus(force = false) {
    if (typeof fetch !== 'function') return Promise.resolve(null);
    if (!force && UPDATE_STATE.loaded) return Promise.resolve(UPDATE_STATE.data);
    if (!force && UPDATE_STATE.promise) return UPDATE_STATE.promise;
    const url = force ? '/course-studio/api/update-check?force=1' : '/course-studio/api/update-check';
    const req = fetch(url, { credentials: 'same-origin', cache: 'no-store' })
      .then((r) => (r && r.ok ? r.json() : null))
      .then((data) => {
        UPDATE_STATE.loaded = true;
        UPDATE_STATE.data = data;
        UPDATE_STATE.promise = null;
        return data;
      })
      .catch(() => {
        UPDATE_STATE.promise = null;
        return null;
      });
    if (!force) UPDATE_STATE.promise = req;
    return req;
  }

  function UpdateNoticeBanner(props) {
    const [info, setInfo] = useState(props && props.initialInfo ? props.initialInfo : (UPDATE_STATE.loaded ? UPDATE_STATE.data : null));
    const [hidden, setHidden] = useState(false);

    useEffect(() => {
      if (props && props.initialInfo) return;
      let alive = true;
      fetchUpdateStatus(false).then((data) => {
        if (alive && data) setInfo(data);
      });
      return () => { alive = false; };
    }, []);

    if (hidden || !info || !info.shouldNotify || !info.hasUpdate || !info.latestVersion) return null;

    const persistPatch = (patch) => {
      setHidden(true);
      if (UPDATE_STATE.data) UPDATE_STATE.data = Object.assign({}, UPDATE_STATE.data, { shouldNotify: false });
      if (typeof fetch !== 'function') return;
      fetch('/course-studio/api/settings', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      }).catch(() => {});
    };

    return h('div', { className: 'csl-update-bar', role: 'status', 'data-update-banner': 'true' },
      h('div', { className: 'csl-update-bar-left' },
        h('span', { className: 'csl-update-dot', 'aria-hidden': true }),
        h('strong', null, '发现插件新版本 v' + info.latestVersion),
        h('span', null, '（当前 v' + (info.currentVersion || getClientVersion()) + '）')),
      h('div', { className: 'csl-update-actions' },
        h('a', {
          className: 'csl-update-link',
          href: info.releaseUrl || info.repoUrl || 'https://github.com/Ritual06/dsh-course-studio',
          target: '_blank',
          rel: 'noopener noreferrer',
        }, '查看更新 ↗'),
        h('button', {
          type: 'button',
          className: 'csl-update-ghost',
          onClick: () => persistPatch({ updateConfig: { dismissedVersion: info.latestVersion } }),
        }, '忽略此版本'),
        h('button', {
          type: 'button',
          className: 'csl-update-ghost',
          onClick: () => persistPatch({ updateConfig: { notifyOnNewVersion: false } }),
        }, '关闭提醒')));
  }

  function ProgressRing({ percent, label, small = false, color }) {
    const pct = Math.max(0, Math.min(100, Number.isFinite(Number(percent)) ? Number(percent) : 0));
    const r = 38;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - pct / 100);
    const stroke = color || (pct >= 80 ? '#45cf95' : pct >= 60 ? '#efa24c' : '#f07488');
    const display = Number.isInteger(pct) ? pct + '%' : pct.toFixed(1) + '%';
    return h('div', { className: 'csl-ring-wrap' + (small ? ' is-sm' : ''), role: 'img', 'aria-label': (label || '进度') + ' ' + display },
      h('svg', { className: 'csl-ring-svg', viewBox: '0 0 96 96' },
        h('circle', { className: 'csl-ring-bg', cx: 48, cy: 48, r }),
        h('circle', { className: 'csl-ring-fg', cx: 48, cy: 48, r, stroke, strokeDasharray: c.toFixed(2), strokeDashoffset: offset.toFixed(2) })),
      h('div', { className: 'csl-ring-center' },
        h('span', { className: 'csl-ring-val', style: { color: stroke } }, display),
        label ? h('span', { className: 'csl-ring-sub' }, label) : null));
  }

  function normalizeGrading(raw, context = {}) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const rawItems = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.questions) ? raw.questions : []);
    const items = rawItems.slice(0, 30).map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const correct = item.correct === true || item.status === 'correct' || item.status === 'passed';
      return {
        no: item.no != null ? String(item.no) : String(idx + 1),
        label: cleanText(item.label || item.title || item.topic || item.prompt || ('第 ' + (idx + 1) + ' 题'), 80),
        correct,
        statusText: cleanText(item.statusText || (correct ? '正确' : '错误'), 24),
      };
    }).filter(Boolean);
    const total = finiteNumber(raw.total) > 0 ? Math.round(Number(raw.total)) : (items.length || 0);
    const correct = finiteNumber(raw.correct) >= 0 ? Math.round(Number(raw.correct)) : items.filter((x) => x.correct).length;
    const wrong = finiteNumber(raw.wrong) >= 0 ? Math.round(Number(raw.wrong)) : Math.max(0, total - correct);
    const pctNum = finiteNumber(raw.percent != null ? raw.percent : raw.accuracy);
    const percent = Number.isFinite(pctNum) ? Math.max(0, Math.min(100, pctNum)) : (total > 0 ? Math.round((correct / total) * 1000) / 10 : 0);
    const score = finiteNumber(raw.score);
    const maxScore = finiteNumber(raw.maxScore != null ? raw.maxScore : raw.fullScore);
    const hasScore = Number.isFinite(score) && Number.isFinite(maxScore) && maxScore > 0;
    if (!total && !hasScore && !items.length) return null;
    const passed = typeof raw.passed === 'boolean' ? raw.passed : (wrong === 0 && correct > 0);
    const isRemedial = raw.isRemedial === true
      || String(raw.mode || raw.roundType || '').toLowerCase() === 'remedial'
      || /补测/.test(String(raw.title || raw.label || context.eyebrow || context.title || ''));
    return {
      percent,
      score: hasScore ? score : correct,
      maxScore: hasScore ? maxScore : total,
      scoreUnit: cleanText(raw.scoreUnit || (hasScore ? '分' : '题'), 8),
      correct,
      wrong,
      total: total || (correct + wrong),
      passed,
      isRemedial,
      rateLabel: cleanText(raw.rateLabel || (isRemedial ? '补测正确率' : '本轮正确率'), 20),
      scoreLabel: cleanText(raw.scoreLabel || (isRemedial ? '补测得分' : '本轮得分'), 20),
      badgeText: cleanText(raw.badgeText || (isRemedial ? (passed ? '补测已通过' : '补测批改') : (passed ? '本轮全对' : '')), 24),
      summary: String(raw.summary || raw.comment || '').trim().slice(0, 800),
      items,
    };
  }

  function GradingSummaryCard(props) {
    const g = props.grading;
    if (!g) return null;
    return h('section', { className: 'csl-grade-card', 'data-grading-card': 'true', 'data-grading-mode': g.isRemedial ? 'remedial' : 'quiz', 'aria-label': g.isRemedial ? '补测批改打分总览' : '测验批改打分总览' },
      h('div', { className: 'csl-grade-top' },
        h(ProgressRing, { percent: g.percent, label: g.rateLabel }),
        h('div', { className: 'csl-grade-metrics' },
          h('div', { className: 'csl-grade-score-row' },
            h('span', { className: 'csl-grade-score-label' }, g.scoreLabel),
            h('strong', { className: 'csl-grade-score-num' }, String(g.score)),
            h('span', { className: 'csl-grade-score-max' }, '/ ' + g.maxScore + g.scoreUnit),
            g.badgeText ? h('span', { className: 'csl-grade-badge ' + (g.passed ? 'is-passed' : (g.isRemedial ? 'is-remedial' : '')) }, g.badgeText) : null),
          h('div', { className: 'csl-grade-counts' },
            h('div', { className: 'csl-grade-count is-ok' }, h('b', null, g.correct + ' 题'), h('span', null, '正确')),
            h('div', { className: 'csl-grade-count is-err' }, h('b', null, g.wrong + ' 题'), h('span', null, '错误'))))),
      g.items.length ? h('div', { className: 'csl-grade-list' }, g.items.map((item, idx) =>
        h('div', { key: idx, className: 'csl-grade-row ' + (item.correct ? 'is-ok' : 'is-err') },
          h('div', { className: 'csl-grade-row-left' },
            h('span', { className: 'csl-grade-mark', 'aria-hidden': true }, item.correct ? '✓' : '✕'),
            h('span', { className: 'csl-grade-row-title' }, item.no + '. ' + item.label)),
          h('span', { className: 'csl-grade-status' }, item.statusText)))) : null,
      g.summary ? h('p', { className: 'csl-grade-summary' }, renderRich(g.summary, 'gradesum')) : null);
  }

  function extractChoiceLetters(raw) {
    const text = String(raw == null ? '' : raw).toUpperCase();
    const set = new Set();
    if (/^[A-H,\s、;；]+$/.test(text.trim())) {
      const matches = text.match(/[A-H]/g) || [];
      for (const m of matches) set.add(m);
      return set;
    }
    const lead = text.match(/(?:^|[\s；;、,])([A-H])(?=[.\s、:：]|$)/g) || [];
    for (const m of lead) {
      const letter = m.match(/[A-H]/);
      if (letter) set.add(letter[0]);
    }
    return set;
  }

  function normalizeMistakes(raw) {
    if (!Array.isArray(raw)) return [];
    const out = [];
    for (let i = 0; i < Math.min(raw.length, 15); i++) {
      const m = raw[i];
      if (!m || typeof m !== 'object') continue;
      const prompt = String(m.prompt || m.question || '').trim();
      const explanation = String(m.explanation || m.analysis || m.text || '').trim();
      if (!prompt && !explanation) continue;
      const yourAnswer = m.yourAnswer != null ? String(m.yourAnswer).trim() : '';
      const correctAnswer = m.correctAnswer != null ? String(m.correctAnswer).trim() : '';
      const yourLetters = extractChoiceLetters(yourAnswer);
      const rightLetters = extractChoiceLetters(correctAnswer);
      const rawOpts = Array.isArray(m.options) ? m.options : [];
      const options = rawOpts.slice(0, 10).map((opt, oi) => {
        const key = (typeof opt === 'object' && opt && opt.key)
          ? String(opt.key).trim().toUpperCase()
          : String.fromCharCode(65 + oi);
        const rawText = typeof opt === 'object' && opt ? String(opt.text || opt.label || '') : String(opt || '');
        const text = rawText.replace(/^[A-H][.、:：]\s*/, '').trim();
        let state = typeof opt === 'object' && opt && ['correct', 'extra', 'wrong', 'missed', 'neutral'].includes(opt.state) ? opt.state : '';
        let tag = typeof opt === 'object' && opt ? cleanText(opt.tag, 16) : '';
        if (!state) {
          const isRight = rightLetters.has(key);
          const isPicked = yourLetters.has(key);
          if (isRight && isPicked) state = 'correct';
          else if (isRight && !isPicked) { state = 'missed'; tag = tag || '漏选'; }
          else if (!isRight && isPicked) { state = 'extra'; tag = tag || (rightLetters.size > 1 ? '多选' : '错选'); }
          else state = 'neutral';
        }
        if (state === 'wrong') state = 'extra';
        return { key, text, state, tag };
      });
      const sevRaw = String(m.severity || '').toLowerCase();
      const severity = ['minor', 'moderate', 'severe'].includes(sevRaw)
        ? sevRaw
        : (m.needsRemedial === true ? 'severe' : m.needsRemedial === false ? 'minor' : 'moderate');
      const needsRemedial = typeof m.needsRemedial === 'boolean' ? m.needsRemedial : severity === 'severe';
      const defaultSevLabel = severity === 'severe'
        ? '核心薄弱 · 需补测'
        : severity === 'minor'
          ? '轻微失误 · 免补测'
          : (needsRemedial ? '反复出错 · 需补测' : '审题/边界 · 巩固');
      const rawSteps = Array.isArray(m.steps) ? m.steps : [];
      const steps = rawSteps.map((s) => (typeof s === 'string'
        ? { text: s.trim(), math: '' }
        : { text: String((s && (s.text || s.label)) || '').trim(), math: String((s && s.math) || '').trim() })).filter((s) => s.text || s.math);
      out.push({
        no: cleanText(m.no || String(i + 1).padStart(2, '0'), 8),
        questionNo: m.questionNo != null ? String(m.questionNo) : String(i + 1),
        type: cleanText(m.type || '', 16),
        scoreText: cleanText(m.scoreText || m.score || '', 24),
        prompt,
        options,
        yourAnswer,
        correctAnswer,
        heading: cleanText(m.heading || m.explainTitle || ('第 ' + (m.questionNo != null ? m.questionNo : (i + 1)) + ' 题错因解析'), 90),
        severity,
        severityLabel: cleanText(m.severityLabel || defaultSevLabel, 32),
        needsRemedial,
        causeLabel: cleanText(m.causeLabel || '', 32),
        pitfall: String(m.pitfall || m.trap || '').trim().slice(0, 400),
        explanation,
        visual: normalizeVisual(m.visual, [m.title,m.prompt,m.pitfall].join(" ")),
        figure: normalizeFigure(m.figure),
        steps,
        remediationNote: String(m.remediationNote || m.remedialNote || '').trim().slice(0, 300),
      });
    }
    return out;
  }

  function MistakeReviewList(props) {
    const mistakes = Array.isArray(props.mistakes) ? props.mistakes : [];
    const isRemedial = Boolean(props.isRemedial);
    if (!mistakes.length) return null;
    return h('div', { className: 'csl-mistakes', 'data-mistakes-section': 'true' }, mistakes.map((m, idx) =>
      h('section', { key: idx, className: 'csl-mistake', 'data-mistake-severity': m.severity },
        h('h2', { className: 'csl-mistake-sec-title' }, m.no + ' / ' + (isRemedial ? '补测错题解析' : '错题解析')),
        h('div', { className: 'csl-orig-card', 'data-mistake-original': 'true' },
          h('div', { className: 'csl-orig-head' },
            h('span', { className: 'csl-orig-kicker' }, isRemedial ? ('补测原题 · QUESTION ' + String(m.questionNo).padStart(2, '0')) : ('原题 · QUESTION ' + String(m.questionNo).padStart(2, '0'))),
            h('div', { className: 'csl-orig-badges' },
              m.causeLabel ? h('span', { className: 'csl-sev-badge is-' + m.severity }, m.causeLabel) : null,
              h('span', { className: 'csl-sev-badge is-' + m.severity }, m.severityLabel),
              (m.type || m.scoreText) ? h('span', { className: 'csl-score-pill' }, [m.type, m.scoreText].filter(Boolean).join(' · ')) : null)),
          m.prompt ? h('p', { className: 'csl-orig-prompt' }, renderRich(m.prompt, 'mprompt-' + idx)) : null,
          m.options.length ? h('div', { className: 'csl-orig-opts' }, m.options.map((opt, oi) => {
            const icon = opt.state === 'correct' ? '✓' : opt.state === 'extra' ? '✕' : opt.state === 'missed' ? '!' : '○';
            return h('div', { key: oi, className: 'csl-orig-opt is-' + opt.state },
              h('div', { className: 'csl-orig-opt-left' },
                h('span', { className: 'csl-orig-opt-icon', 'aria-hidden': true }, icon),
                h('span', null, opt.key + '. ', renderRich(opt.text, 'mopt-' + idx + '-' + oi))),
              opt.tag ? h('span', { className: 'csl-orig-opt-tag' }, opt.tag) : null);
          })) : null,
          (m.yourAnswer || m.correctAnswer) ? h('div', { className: 'csl-orig-compare' },
            h('div', { className: 'csl-orig-ans-col is-yours' },
              h('span', null, '你的答案'),
              h('strong', null, m.yourAnswer || '未作答')),
            h('div', { className: 'csl-orig-ans-col is-right' },
              h('span', null, '正确答案'),
              h('strong', null, m.correctAnswer || '—'))) : null),
        h('div', { className: 'csl-mistake-explain' },
          h('h3', { className: 'csl-mistake-explain-h' }, renderRich(m.heading, 'mhead-' + idx)),
          m.pitfall ? h('div', { className: 'csl-pitfall', 'data-mistake-pitfall': 'true' },
            h('b', null, '易错点：'),
            renderRich(m.pitfall, 'mpit-' + idx)) : null,
          m.explanation ? h('p', { className: 'csl-mistake-body' }, renderRich(m.explanation, 'mexp-' + idx)) : null,
          m.visual ? h(ZoomFrame, { visual: m.visual }) : null,
          m.figure ? h(Figure, { figure: m.figure }) : null,
          m.steps.length ? h('ol', { className: 'csl-steps' }, m.steps.map((step, si) =>
            h('li', { key: si, className: 'csl-step' },
              h('span', { className: 'csl-step-no', 'aria-hidden': true }, String(si + 1)),
              h('span', { className: 'csl-step-copy' },
                step.text ? h('span', { className: 'csl-step-text' }, renderRich(step.text, 'mstep-' + idx + '-' + si)) : null,
                step.math ? h(MathBlock, { source: step.math, className: 'csl-step-math' }) : null)))) : null,
          m.remediationNote ? h('div', {
            className: 'csl-remedial-bar ' + (m.needsRemedial ? 'is-required' : 'is-skipped'),
            'data-remedial-decision': m.needsRemedial ? 'required' : 'skipped',
          }, h('span', { 'aria-hidden': true }, m.needsRemedial ? '🎯' : '✓'),
          h('span', null, renderRich(m.remediationNote, 'mrem-' + idx))) : null))));
  }

  function normalizeStats(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const cumulativeRate = finiteNumber(raw.cumulativeRate != null ? raw.cumulativeRate : raw.cumulativeAccuracy);
    const firstRate = finiteNumber(raw.firstRate != null ? raw.firstRate : raw.firstCorrectRate);
    const trend = (Array.isArray(raw.trend) ? raw.trend : (Array.isArray(raw.recentTrend) ? raw.recentTrend : []))
      .slice(-10)
      .map((pt, i) => {
        if (!pt || typeof pt !== 'object') return null;
        const val = finiteNumber(pt.percent != null ? pt.percent : pt.value);
        if (!Number.isFinite(val)) return null;
        return {
          label: cleanText(pt.label || pt.chapterTitle || ('第' + (i + 1) + '轮'), 16),
          percent: Math.max(0, Math.min(100, val)),
        };
      })
      .filter(Boolean);
    const rows = (Array.isArray(raw.rows) ? raw.rows : []).slice(0, 8).map((r) => {
      if (typeof r === 'string') {
        const text = cleanText(r, 80);
        if (!text) return null;
        const m = text.match(/^([^：:]+)[：:]\s*(.+)$/);
        if (m) {
          const label = cleanText(m[1], 40);
          const value = cleanText(m[2], 40);
          const tone = /100%|^0\s*[个项题]?$/.test(value) ? 'ok' : '';
          return { label, value, tone };
        }
        return { label: text, value: '', tone: '' };
      }
      if (!r || typeof r !== 'object') return null;
      const label = cleanText(r.label || r.title || r.name, 40);
      const value = cleanText(r.value, 40);
      if (!label && !value) return null;
      const tone = ['ok', 'warn', 'err', 'accent'].includes(r.tone) ? r.tone : '';
      return { label, value, tone };
    }).filter(Boolean);
    if (!Number.isFinite(cumulativeRate) && !Number.isFinite(firstRate) && !trend.length && !rows.length) return null;
    return {
      title: cleanText(raw.title || '累计学习成绩', 40),
      cumulativeRate: Number.isFinite(cumulativeRate) ? Math.max(0, Math.min(100, cumulativeRate)) : null,
      cumulativeDetail: cleanText(raw.cumulativeDetail || '', 40),
      cumulativeDelta: cleanText(raw.cumulativeDelta || '', 40),
      firstRate: Number.isFinite(firstRate) ? Math.max(0, Math.min(100, firstRate)) : null,
      firstDetail: cleanText(raw.firstDetail || '', 40),
      trendTitle: cleanText(raw.trendTitle || '近期测验正确率变化', 40),
      trend,
      rows,
    };
  }

  function AccuracyTrendChart({ trend }) {
    if (!Array.isArray(trend) || !trend.length) return null;
    const W = 560, H = 176, L = 40, R = 24, T = 20, B = 32;
    const pw = W - L - R, ph = H - T - B;
    const count = trend.length;
    const xOf = (i) => count === 1 ? L + pw / 2 : L + (pw * i) / (count - 1);
    const yOf = (pct) => T + ph - (pct / 100) * ph;
    const pts = trend.map((d, i) => [xOf(i), yOf(d.percent), d]);
    const linePath = pts.map((p, i) => (i === 0 ? 'M' : 'L') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const areaPath = pts.length > 1
      ? linePath + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (T + ph) + ' L' + pts[0][0].toFixed(1) + ' ' + (T + ph) + ' Z'
      : '';
    return h('svg', { className: 'csl-trend-svg', viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': '近期测验正确率变化折线图' },
      h('defs', null,
        h('linearGradient', { id: 'cslTrendFill', x1: '0', y1: '0', x2: '0', y2: '1' },
          h('stop', { offset: '0%', stopColor: '#4895ef', stopOpacity: '0.26' }),
          h('stop', { offset: '100%', stopColor: '#4895ef', stopOpacity: '0' }))),
      [0, 25, 50, 75, 100].map((tick) => {
        const y = yOf(tick);
        return h('g', { key: tick },
          h('line', { className: 'csl-trend-grid', x1: L, x2: W - R, y1: y, y2: y, strokeDasharray: tick === 0 ? undefined : '3 4', strokeWidth: 1 }),
          h('text', { className: 'csl-trend-tick', x: L - 8, y: y + 3.5, fontSize: 10.5, textAnchor: 'end', fontFamily: 'system-ui,sans-serif' }, tick + '%'));
      }),
      areaPath ? h('path', { d: areaPath, fill: 'url(#cslTrendFill)' }) : null,
      pts.length > 1 ? h('path', { d: linePath, fill: 'none', stroke: '#4d9bf0', strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round' }) : null,
      pts.map(([x, y, d], i) => h('g', { key: i },
        h('circle', { className: 'csl-trend-dot', cx: x, cy: y, r: 4, fill: '#4d9bf0', strokeWidth: 1.5 }),
        h('text', { className: 'csl-trend-val', x, y: Math.max(12, y - 9), fontSize: 10.5, fontWeight: 600, textAnchor: 'middle', fontFamily: 'system-ui,sans-serif' },
          (Number.isInteger(d.percent) ? d.percent : d.percent.toFixed(1)) + '%'),
        h('text', { className: 'csl-trend-label', x, y: H - 8, fontSize: 11, textAnchor: 'middle', fontFamily: 'system-ui,sans-serif' }, d.label))));
  }

  function LearningStatsCard(props) {
    const s = props.stats;
    if (!s) return null;
    const fmtPct = (v) => v == null ? '—' : (Number.isInteger(v) ? v + '%' : v.toFixed(1) + '%');
    return h('section', { 'data-stats-card': 'true', 'aria-label': s.title },
      h('h2', { className: 'csl-dash-title' }, s.title),
      h('div', { className: 'csl-stats-card' },
        (s.cumulativeRate != null || s.firstRate != null) ? h('div', { className: 'csl-stats-kpis' },
          s.cumulativeRate != null ? h('div', { className: 'csl-stats-kpi is-accent' },
            h('span', { className: 'csl-stats-kpi-label' }, '累计正确率（含补测）'),
            h('strong', { className: 'csl-stats-kpi-val' }, fmtPct(s.cumulativeRate)),
            s.cumulativeDetail ? h('span', { className: 'csl-stats-kpi-sub' }, s.cumulativeDetail) : null,
            s.cumulativeDelta ? h('span', { className: 'csl-stats-kpi-delta' }, s.cumulativeDelta) : null) : null,
          s.firstRate != null ? h('div', { className: 'csl-stats-kpi' },
            h('span', { className: 'csl-stats-kpi-label' }, '首次答卷正确率'),
            h('strong', { className: 'csl-stats-kpi-val' }, fmtPct(s.firstRate)),
            s.firstDetail ? h('span', { className: 'csl-stats-kpi-sub' }, s.firstDetail) : null) : null) : null,
        s.trend.length ? h('div', { className: 'csl-trend-box' },
          h('div', { className: 'csl-trend-title' }, s.trendTitle),
          h(AccuracyTrendChart, { trend: s.trend })) : null,
        s.rows.length ? h('div', { className: 'csl-stats-rows' }, s.rows.map((r, i) =>
          h('div', { key: i, className: 'csl-stats-row' },
            h('span', { className: 'csl-stats-row-label' }, r.label),
            h('span', { className: 'csl-stats-row-val' + (r.tone ? ' is-' + r.tone : '') }, r.value)))) : null));
  }

  function normalizeProgress(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const chapterPercent = finiteNumber(raw.chapterPercent != null ? raw.chapterPercent : raw.percent);
    const coursePercent = finiteNumber(raw.coursePercent);
    const rawUnits = Array.isArray(raw.units) ? raw.units : (Array.isArray(raw.chapters) ? raw.chapters : []);
    const units = rawUnits.slice(0, 20).map((u) => {
      if (!u || typeof u !== 'object') return null;
      const title = cleanText(u.title || u.name || u.label, 60);
      if (!title) return null;
      const rawStatus = String(u.status || '').trim();
      const stRaw = rawStatus.toLowerCase();
      const status = (stRaw === 'passed' || stRaw === 'done' || /已通过|已完成|通过|掌握/.test(rawStatus)) ? 'passed'
        : (stRaw === 'review' || stRaw === 'in_progress' || /学习中|待巩固|待补测|待订正|进行中/.test(rawStatus)) ? 'review'
        : (stRaw === 'next' || /下一/.test(rawStatus)) ? 'next'
        : (stRaw === 'current' || /当前/.test(rawStatus)) ? 'current'
        : 'pending';
      const defaultStatus = status === 'passed' ? '已通过' : status === 'review' ? '学习中 / 待巩固' : status === 'next' ? '下一章' : status === 'current' ? '当前' : '未开始';
      const pct = finiteNumber(u.percent);
      const fallbackMeta = Number.isFinite(pct) ? ((Number.isInteger(pct) ? pct : pct.toFixed(1)) + '%') : '';
      return {
        title,
        meta: cleanText(u.meta || u.pages || u.subtitle || fallbackMeta, 40),
        status,
        statusText: cleanText(u.statusText || (/^(passed|done|review|in_progress|next|current|pending|not_started)$/i.test(rawStatus) || !rawStatus ? defaultStatus : rawStatus), 30),
      };
    }).filter(Boolean);
    const courseMetrics = (Array.isArray(raw.courseMetrics) ? raw.courseMetrics : (Array.isArray(raw.metrics) ? raw.metrics : []))
      .slice(0, 4)
      .map((m) => {
        if (typeof m === 'string') {
          const text = cleanText(m, 48);
          if (!text) return null;
          const pair = text.match(/^([^：:]+)[：:]\s*(.+)$/);
          if (pair) return { label: cleanText(pair[1], 30), value: cleanText(pair[2], 24) };
          const clause = text.match(/^([^，,；;]+)[，,；;]\s*(.+)$/);
          if (clause) return { value: cleanText(clause[1], 24), label: cleanText(clause[2], 30) };
          const numMatch = text.match(/^([^\d]+?)\s*(\d[\d./\s%]*[\u4e00-\u9fa5]*)$/);
          if (numMatch) return { label: cleanText(numMatch[1], 30), value: cleanText(numMatch[2], 24) };
          return { value: cleanText(text, 24), label: '' };
        }
        return m && typeof m === 'object' ? { value: cleanText(m.value, 24), label: cleanText(m.label, 30) } : null;
      })
      .filter((m) => m && (m.value || m.label));
    if (!Number.isFinite(chapterPercent) && !Number.isFinite(coursePercent) && !units.length) return null;
    return {
      title: cleanText(raw.title || '章节学习进度', 40),
      chapterPercent: Number.isFinite(chapterPercent) ? Math.max(0, Math.min(100, chapterPercent)) : null,
      chapterRingLabel: cleanText(raw.chapterRingLabel || '章节进度', 16),
      chapterTitle: cleanText(raw.chapterTitle || '', 60),
      chapterSubtitle: cleanText(raw.chapterSubtitle || '', 80),
      units,
      courseTitle: cleanText(raw.courseTitle || '全课程学习进度', 40),
      courseSubtitle: cleanText(raw.courseSubtitle || '', 50),
      coursePercent: Number.isFinite(coursePercent) ? Math.max(0, Math.min(100, coursePercent)) : null,
      courseMetrics,
      footerNote: cleanText(raw.footerNote || '', 140),
    };
  }

  function CourseProgressCard(props) {
    const p = props.progress;
    if (!p) return null;
    return h('section', { 'data-progress-card': 'true', 'aria-label': p.title },
      h('h2', { className: 'csl-dash-title' }, p.title),
      h('div', { className: 'csl-progress-card' },
        (p.chapterPercent != null || p.chapterTitle) ? h('div', { className: 'csl-prog-head' },
          p.chapterPercent != null ? h(ProgressRing, { percent: p.chapterPercent, label: p.chapterRingLabel, small: true, color: '#52c4d8' }) : null,
          h('div', { className: 'csl-prog-head-copy' },
            p.chapterTitle ? h('h3', { className: 'csl-prog-ch-title' }, p.chapterTitle) : null,
            p.chapterSubtitle ? h('p', { className: 'csl-prog-ch-sub' }, p.chapterSubtitle) : null)) : null,
        p.units.length ? h('div', { className: 'csl-prog-units' }, p.units.map((u, idx) =>
          h('div', { key: idx, className: 'csl-prog-unit is-' + u.status },
            h('div', { className: 'csl-prog-unit-left' },
              h('span', { className: 'csl-prog-dot', 'aria-hidden': true }),
              h('div', null,
                h('div', { className: 'csl-prog-unit-name' }, u.title),
                u.meta ? h('div', { className: 'csl-prog-unit-meta' }, u.meta) : null)),
            h('span', { className: 'csl-prog-unit-status' }, u.statusText)))) : null,
        (p.coursePercent != null || p.courseMetrics.length) ? h('div', { className: 'csl-course-prog' },
          h('div', { className: 'csl-course-prog-head' },
            h('div', null,
              h('span', { className: 'csl-course-prog-title' }, p.courseTitle),
              p.courseSubtitle ? h('span', { className: 'csl-course-prog-sub' }, p.courseSubtitle) : null),
            p.coursePercent != null ? h('span', { className: 'csl-course-prog-pct' }, (Number.isInteger(p.coursePercent) ? p.coursePercent : p.coursePercent.toFixed(1)) + '%') : null),
          p.coursePercent != null ? h('div', { className: 'csl-course-bar' },
            h('div', { className: 'csl-course-bar-fill', style: { width: p.coursePercent + '%' } })) : null,
          p.courseMetrics.length ? (() => {
            const hasLongVal = p.courseMetrics.some((m) => String(m.value || '').length > 9);
            const cols = p.courseMetrics.length === 1 ? 1
              : (p.courseMetrics.length === 2 || p.courseMetrics.length === 4 || hasLongVal) ? 2
              : 3;
            return h('div', { className: 'csl-course-metrics is-cols-' + cols }, p.courseMetrics.map((m, i) => {
              const compact = String(m.value || '').length > 8;
              return h('div', { key: i, className: 'csl-course-metric' + (compact ? ' is-compact' : '') },
                h('b', null, m.value),
                m.label ? h('span', null, m.label) : null);
            }));
          })() : null) : null,
        p.footerNote ? h('p', { className: 'csl-prog-foot' }, p.footerNote) : null));
  }

  function normalizeActions(data, view) {
    // 若批改卡下方附带待完成的补测卷，或尚有需要补测的未解决错题，禁止提前渲染「下一步/重做原题/继续下一章」按钮。
    if (view.grading && (view.quiz || (Array.isArray(view.mistakes) && view.mistakes.some((m) => m.needsRemedial)))) {
      return [];
    }
    const list = [];
    const rawList = Array.isArray(data.actions) ? data.actions : [];
    const cont = data.continueAction;
    if (cont && typeof cont === 'object') {
      const label = cleanText(cont.label || '继续学习', 32);
      const prompt = String(cont.prompt || '继续学习').trim().slice(0, 300);
      list.push({
        label,
        prompt,
        subtitle: cleanText(cont.subtitle || cont.description || '', 90),
        primary: true,
      });
    } else if (typeof cont === 'string' && cont.trim()) {
      list.push({ label: cleanText(cont, 32), prompt: cont.trim(), subtitle: '', primary: true });
    }
    for (const item of rawList.slice(0, 4)) {
      if (!item || typeof item !== 'object') continue;
      const label = cleanText(item.label || item.title, 32);
      const prompt = String(item.prompt || item.message || label).trim().slice(0, 300);
      if (!label || !prompt) continue;
      list.push({
        label,
        prompt,
        subtitle: cleanText(item.subtitle || item.description || '', 90),
        primary: item.primary === true || (!list.length),
      });
    }
    // 批改或进度卡若未显式写 continueAction 且当前章节已完成（无未完成补测卷与待补测错题），自动附带「继续学习」按钮，按一下即续学。
    if (!list.length && (view.grading || view.progress) && !view.quiz && !view.statsSuppressed) {
      list.push({
        label: '继续学习',
        prompt: '继续学习',
        subtitle: '点击直接继续下一节课程或巩固任务',
        primary: true,
      });
    }
    return list;
  }

  function ContinueActionBar(props) {
    const actions = Array.isArray(props.actions) ? props.actions : [];
    const sessionId = props.sessionId || '';
    const sendHandler = props.onSend || props.hostBridge?.send || null;
    const [state, setState] = useState({ status: 'idle', activeLabel: '', message: '' });
    if (!actions.length) return null;
    const primary = actions.find((a) => a.primary) || actions[0];
    const trigger = async (action) => {
      if (state.status === 'sending') return;
      if (typeof sendHandler !== 'function') {
        setState({ status: 'error', activeLabel: action.label, message: '当前预览环境未连接 DSH 会话，请在对话中输入「' + action.prompt + '」。' });
        return;
      }
      setState({ status: 'sending', activeLabel: action.label, message: '正在发送「' + action.label + '」到当前导师会话…' });
      try {
        await sendHandler({ sessionId, text: action.prompt, images: [] });
        setState({ status: 'sent', activeLabel: action.label, message: '已发送「' + action.label + '」，导师正在准备下一轮内容…' });
      } catch (err) {
        setState({ status: 'error', activeLabel: action.label, message: '发送失败，请重试：' + String((err && err.message) || err) });
      }
    };
    return h('div', { className: 'csl-actions-bar', 'data-continue-bar': 'true' },
      h('div', { className: 'csl-actions-copy' },
        h('strong', null, primary.subtitle ? '下一步学习' : '准备好继续了吗？'),
        h('span', null, primary.subtitle || '点击按钮一键发送指令给导师，立即无缝衔接下一段学习。'),
        state.message ? h('span', { className: 'csl-send-msg ' + (state.status === 'sent' ? 'is-ok' : state.status === 'error' ? 'is-err' : 'is-warn') }, state.message) : null),
      h('div', { className: 'csl-actions-btns' }, actions.map((action, idx) => {
        const isPrimary = action.primary || idx === 0;
        const isBusy = state.status === 'sending' && state.activeLabel === action.label;
        const isDone = state.status === 'sent' && state.activeLabel === action.label;
        return h('button', {
          key: idx,
          type: 'button',
          className: (isPrimary ? 'csl-continue-btn' : 'csl-action-secondary') + (isDone ? ' is-sent' : ''),
          disabled: state.status === 'sending',
          'data-continue-action': isPrimary ? 'primary' : 'secondary',
          onClick: () => trigger(action),
        }, isBusy ? '正在继续…' : isDone ? '✓ 已触发继续' : (action.label + (isPrimary ? ' →' : '')));
      })));
  }

  function normalizeLesson(data) {
    const thesis = typeof data.thesis === 'string'
      ? { label: '一句话抓本质', text: data.thesis, figure: null }
      : { label: (data.thesis && data.thesis.label) || '一句话抓本质', text: (data.thesis && data.thesis.text) || '', figure: normalizeFigure(data.thesis && data.thesis.figure) };
    const formula = data.formula && data.formula.expr ? Object.assign({}, data.formula, { figure: normalizeFigure(data.formula.figure) }) : null;
    const points = Array.isArray(data.points) ? data.points.filter(x => x && (x.text || x.title || x.conclusion || x.figure || x.visual || x.challenge || (Array.isArray(x.steps) && x.steps.length))).map(point => ({
      title: point.title || '',
      subtitle: point.subtitle || '',
      text: point.text || '',
      challenge: normalizeChallenge(point.challenge),
      steps: Array.isArray(point.steps) ? point.steps.map(step => typeof step === 'string' ? { text: step, math: '' } : { text: (step && (step.text || step.label)) || '', math: (step && step.math) || '' }).filter(step => step.text || step.math) : [],
      conclusion: point.conclusion || '',
      expand: point.expand || '',
      figure: normalizeFigure(point.figure),
      visual: normalizeVisual(point.visual, [point.title,point.subtitle,point.text].join(" ")),
    })) : [];
    const rawTrap = data.trap;
    const trap = rawTrap && typeof rawTrap === 'object'
      ? { title: rawTrap.title || '易错辨析', text: rawTrap.text || '', figure: normalizeFigure(rawTrap.figure) }
      : rawTrap ? { title: '易错辨析', text: String(rawTrap), figure: null } : null;
    const lab = data.lab && (data.lab.type === 'exposure' || data.lab.type === 'clipping') ? data.lab : null;
    const quiz = data.quiz && Array.isArray(data.quiz.questions) && data.quiz.questions.length ? data.quiz : null;
    const grading = normalizeGrading(data.grading, { eyebrow: data.eyebrow, title: data.title });
    const mistakes = normalizeMistakes(data.mistakes);
    // 章节学习未结束前（存在待完成的补测卷、仍有需补测错题、或未通过且未声明轻微笔误免补测结章）禁止提前渲染累计正确率统计与章节学习进度。
    const hasPendingRemedialQuiz = Boolean(grading && quiz);
    const hasUnresolvedRemedialMistake = mistakes.some((m) => m.needsRemedial);
    const hasUnwaivedFailure = Boolean(
      grading
      && !grading.passed
      && data.chapterCompleted !== true
      && (hasPendingRemedialQuiz || hasUnresolvedRemedialMistake || mistakes.length === 0)
    );
    const statsSuppressed = hasPendingRemedialQuiz || hasUnresolvedRemedialMistake || hasUnwaivedFailure;
    const stats = statsSuppressed ? null : normalizeStats(data.stats);
    const progress = statsSuppressed ? null : normalizeProgress(data.progress);
    const base = { thesis, formula, points, trap, lab, quiz, grading, mistakes, stats, progress, statsSuppressed };
    base.actions = normalizeActions(data, base);
    return base;
  }
  function isFilled(value) { return typeof value === 'string' ? value.trim().length > 0 : value != null; }

  function LessonCard(props) {
    const data = props.data || {};
    const palette = PALETTES[data.accent] || PALETTES.teal;
    const view = normalizeLesson(data);
    const points = view.points;
    const topVisual = data.visual ? normalizeVisual(data.visual, data.title || '') : null;
    const isCompact = Boolean(data.compact) || (Boolean(topVisual) && !data.title && !points.length && !view.grading && !view.quiz);
    const showHero = !isCompact && Boolean(data.title || data.subtitle || (!topVisual && !view.grading));
    const showPointIndex = points.length > 1;
    useEffect(() => {
      if (props.sessionId && getSideChatConfig().enabled !== false) {
        ensureCompanionOpen(props.sessionId);
      }
    }, [props.sessionId]);
    const pointBlocks = points.map((point, i) => {
      const collapsible = Boolean(point.expand || point.steps.length >= 3);
      const legacySplit = !point.challenge && collapsible ? extractLegacyGivens(point.steps) : { givensStep: null, restSteps: point.steps };
      const stepsToRender = legacySplit.restSteps;
      const steps = stepsToRender.length
        ? h('ol', { className: 'csl-steps' }, stepsToRender.map((step, si) =>
            h('li', { key: si, className: 'csl-step' },
              h('span', { className: 'csl-step-no', 'aria-hidden': true }, String(si + 1)),
              h('span', { className: 'csl-step-copy' },
                step.text ? h('span', { className: 'csl-step-text' }, renderRich(step.text, 'step' + i + '-' + si)) : null,
                step.math ? h(MathBlock, { source: step.math, className: 'csl-step-math' }) : null))))
        : null;
      const visual = point.visual ? h(ZoomFrame, { visual: point.visual }) : null;
      return h('section', { key: i, className: 'csl-panel csl-point' },
        point.title ? h('div', { className: 'csl-point-head' },
          showPointIndex ? h('span', { className: 'csl-point-index', 'aria-hidden': true }, String(i + 1).padStart(2, '0')) : null,
          h('div', { className: 'csl-point-title-block' },
            h('h2', { className: 'csl-point-title' }, renderRich(point.title, 'pointtitle' + i)),
            point.subtitle ? h('p', { className: 'csl-point-sub' }, renderRich(point.subtitle, 'pointsub' + i)) : null)) : null,
        h('div', { className: 'csl-point-copy' },
          point.text ? h('p', { className: 'csl-point-text' }, renderRich(point.text, 'point' + i)) : null,
          visual,
          point.challenge ? h(ChallengeBlock, { challenge: point.challenge, prefix: 'p' + i + '-ch' }) : null,
          legacySplit.givensStep ? h('div', { className: 'csl-legacy-givens', 'data-legacy-givens': 'true' },
            h('span', { className: 'csl-legacy-givens-tag' }, '已知条件'),
            renderRich(legacySplit.givensStep.text, 'legacy-g-' + i),
            legacySplit.givensStep.math ? h(MathBlock, { source: legacySplit.givensStep.math, className: 'csl-step-math' }) : null) : null,
          steps && collapsible
            ? h('details', { className: 'csl-more' }, h('summary', null, point.expand || '逐步看推导', h('span', null, stepsToRender.length + ' 步')), steps)
            : steps,
          point.conclusion ? h('p', { className: 'csl-point-conclusion' }, renderRich(point.conclusion, 'concl' + i)) : null),
        point.figure ? h(Figure, { figure: point.figure }) : null);
    });
    const app = useAppearance(props.appearance, props.hostTheme);
    const accentColor = app.resolvedTheme === 'light' ? (palette.lightA || palette.a) : palette.a;
    return h('article', {
      className: 'csl-root' + (isCompact ? ' is-compact-visual' : ''),
      'data-csl-theme': app.resolvedTheme,
      'data-csl-surface': app.surface,
      'data-csl-sync': app.syncWithHost ? 'true' : 'false',
      style: { '--csl-a': accentColor },
    },
      h('style', null, CSS_FINAL),
      h('div', { className: 'csl-paper' }, h('div', { className: 'csl-shell' },
        !isCompact ? h(UpdateNoticeBanner, { initialInfo: props.updateInfo }) : null,
        showHero ? h('header', { className: 'csl-hero' },
          h('div', { className: 'csl-eyebrow' }, data.eyebrow || '学习模式'),
          h('h1', { className: 'csl-title' }, renderRich(data.title || '本节讲解', 'title')),
          data.subtitle ? h('p', { className: 'csl-subtitle' }, renderRich(data.subtitle, 'subtitle')) : null) : null,
        h('div', { className: 'csl-body' },
          topVisual ? h(ZoomFrame, { visual: topVisual }) : null,
          view.grading ? h(GradingSummaryCard, { grading: view.grading }) : null,
          view.mistakes.length ? h(MistakeReviewList, { mistakes: view.mistakes, isRemedial: Boolean(view.grading && view.grading.isRemedial) }) : null,
          (view.thesis.text || view.formula) ? h('div', { className: 'csl-overview' },
            view.thesis.text ? h('section', { className: 'csl-panel csl-thesis' },
              h('h2', { className: 'csl-kicker' }, view.thesis.label || '一句话抓本质'),
              h('p', { className: 'csl-thesis-text' }, renderRich(view.thesis.text, 'thesis')),
              view.thesis.figure ? h(Figure, { figure: view.thesis.figure }) : null) : null,
            view.formula ? h('section', { className: 'csl-panel csl-formula' },
              h('h2', { className: 'csl-kicker' }, view.formula.label || '核心公式'),
              h('div', { className: 'csl-formula-expr' }, h(MathBlock, { source: view.formula.expr, className: 'csl-formula-math' })),
              view.formula.note ? h('div', { className: 'csl-formula-note' }, renderRich(view.formula.note, 'formulanote')) : null,
              Array.isArray(view.formula.legend) && view.formula.legend.length ? h('div', { className: 'csl-legend' }, view.formula.legend.map((item, i) => h('span', { key: i }, h('b', { className: 'csl-symbol' }, renderSymbol(item.symbol, 'legendSymbol' + i)), renderRich(item.text, 'legend' + i)))) : null,
              view.formula.figure ? h(Figure, { figure: view.formula.figure }) : null) : null) : null,
          points.length ? h('div', { className: 'csl-points' }, pointBlocks) : null,
          view.trap && (view.trap.text || view.trap.figure) ? h('aside', { className: 'csl-trap' },
            h('div', { className: 'csl-trap-title' }, renderRich(view.trap.title || '易错辨析', 'traptitle')),
            view.trap.text ? h('p', { className: 'csl-trap-text' }, renderRich(view.trap.text, 'trap')) : null,
            view.trap.figure ? h(Figure, { figure: view.trap.figure }) : null) : null,
          view.lab ? h(ExposureLab, { config: view.lab, palette }) : null,
          view.quiz ? h(Quiz, { key: JSON.stringify(view.quiz.questions), quiz: view.quiz, isRemedial: Boolean(view.grading || view.quiz.isRemedial || view.quiz.mode === 'remedial' || /补测/.test(String(view.quiz.title || ''))), sessionId: props.sessionId || '', hostBridge: props.hostBridge, onSend: props.onSend }) : null,
          view.stats ? h(LearningStatsCard, { stats: view.stats }) : null,
          view.progress ? h(CourseProgressCard, { progress: view.progress }) : null,
          view.actions.length ? h(ContinueActionBar, { actions: view.actions, sessionId: props.sessionId || '', hostBridge: props.hostBridge, onSend: props.onSend }) : null))));
  }

  function repairLessonJson(source) {
    const src = String(source || '');
    const stack = [];
    let expectKey = false;
    let inString = false;
    let stringIsKey = false;
    let out = '';
    const skipWs = (idx) => {
      while (idx < src.length && /\s/.test(src[idx])) idx++;
      return idx;
    };
    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (!inString) {
        if (ch === '"') {
          inString = true;
          stringIsKey = expectKey;
          out += ch;
        } else {
          if (ch === '{') { stack.push('{'); expectKey = true; }
          else if (ch === '[') { stack.push('['); expectKey = false; }
          else if (ch === ':') { expectKey = false; }
          else if (ch === ',') { expectKey = stack[stack.length - 1] === '{'; }
          else if (ch === '}' || ch === ']') { stack.pop(); expectKey = false; }
          out += ch;
        }
        continue;
      }
      if (ch === '\\') {
        out += ch;
        if (i + 1 < src.length) {
          i++;
          out += src[i];
        }
        continue;
      }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') { out += '\\r'; continue; }
      if (ch === '\t') { out += '\\t'; continue; }
      if (ch === '"') {
        const nextIdx = skipWs(i + 1);
        const nextCh = nextIdx < src.length ? src[nextIdx] : '';
        let isValidClose = false;
        if (stringIsKey) {
          isValidClose = nextCh === ':';
        } else if (!nextCh || nextCh === '}' || nextCh === ']') {
          isValidClose = true;
        } else if (nextCh === ',') {
          const afterComma = skipWs(nextIdx + 1);
          const container = stack[stack.length - 1];
          if (container === '{') {
            isValidClose = src[afterComma] === '}' || /^"(?:\\.|[^"\\])*"\s*:/.test(src.slice(afterComma));
          } else if (container === '[') {
            const rest = src.slice(afterComma);
            isValidClose = /^[\]{"\-\d\[]|^(?:true|false|null)(?=[\s,\]]|$)/.test(rest);
          } else {
            isValidClose = true;
          }
        }
        if (isValidClose) {
          inString = false;
          out += '"';
        } else {
          out += '\\"';
        }
        continue;
      }
      out += ch;
    }
    return out;
  }

  function parseLesson(raw) {
    let source = String(raw == null ? '' : raw).trim();
    source = source.replace(/^```(?:json|enhance-lesson)?\s*/i, '').replace(/\s*```$/, '');
    try { return JSON.parse(source); } catch (error) { /* tolerate minor JSON glitches */ }
    try { return JSON.parse(source.replace(/,\s*([}\]])/g, '$1')); } catch (error) { /* try quote/newline repair */ }
    try {
      const repaired = repairLessonJson(source);
      return JSON.parse(repaired.replace(/,\s*([}\]])/g, '$1'));
    } catch (error) { return null; }
  }

  // 原生 DSH 会话发送桥接：直接使用 ctx.sessions 与 ctx.fileUpload 向当前讲义所属 sessionId 发消息与图片。
  // 不碰剪贴板、不覆盖聊天输入框草稿、不发送到其它会话。
  function createHostBridge(ctx) {
    return {
      async send({ sessionId, text, images = [] }) {
        const sessions = ctx && typeof ctx.get === 'function' ? ctx.get('sessions') : (ctx && ctx.sessions);
        const fileUpload = ctx && typeof ctx.get === 'function' ? ctx.get('fileUpload') : (ctx && ctx.fileUpload);
        if (!sessions) throw new Error('DSH 会话服务暂不可用，请刷新页面后重试');
        const targetId = sessionId || (sessions.list && sessions.list.getSnapshot && sessions.list.getSnapshot().currentSessionId);
        if (!targetId) throw new Error('无法定位当前讲义所属会话');
        const binding = typeof sessions.binding === 'function' ? sessions.binding(targetId) : null;
        const scoped = typeof sessions.scope === 'function' ? sessions.scope(targetId) : null;
        const session = (binding && binding.session) || (scoped && typeof sessions.sessionOf === 'function' ? sessions.sessionOf(scoped) : null);
        if (!session || typeof session.prompt !== 'function') {
          throw new Error('当前会话尚未就绪或已关闭，请切换回对应学习会话后重试');
        }
        const safeText = String(text || '').trim();
        const safeImages = Array.isArray(images) ? images : [];
        if (!safeText && !safeImages.length) throw new Error('没有可发送的答案或图片');

        const pendingAttachments = safeImages.map((img) => ({
          type: 'image',
          value: Object.assign({ previewUrl: img.previewUrl || '' }, img.name ? { name: img.name } : {}),
        }));
        const submission = typeof session.beginSubmission === 'function'
          ? session.beginSubmission({ mode: 'queue', text: safeText, attachments: pendingAttachments })
          : null;

        let content;
        try {
          const imageParts = [];
          for (const img of safeImages) {
            let uploaded = null;
            if (fileUpload && typeof fileUpload.uploadImage === 'function' && img.file) {
              try {
                const res = await fileUpload.uploadImage(targetId, img.file, img.mediaType || 'image/png', img.name || undefined);
                if (res && res.ok && res.value && res.value.receiptId) uploaded = res.value.receiptId;
                else if (res && res.receiptId) uploaded = res.receiptId;
              } catch (uploadErr) {
                // 上传接口暂不可用时退回到 DSH 原生内联 image 载荷，模型同样可直接读取图像字节。
              }
            }
            if (uploaded) {
              imageParts.push({ type: 'file', receiptId: uploaded });
            } else if (img.data) {
              imageParts.push(Object.assign(
                { type: 'image', mediaType: img.mediaType || 'image/png', data: img.data },
                img.name ? { name: img.name } : {}
              ));
            } else {
              throw new Error('图片 ' + (img.name || '') + ' 缺少有效图像数据');
            }
          }
          content = safeText ? imageParts.concat([{ type: 'text', text: safeText }]) : imageParts;
        } catch (error) {
          if (submission && typeof submission.abandon === 'function') submission.abandon();
          throw error;
        }

        const result = await session.prompt(content, 'queue', undefined, submission ? submission.requestId : undefined);
        if (result && result.ok === false) {
          if (submission && typeof submission.abandon === 'function') submission.abandon();
          throw new Error((result.error && result.error.message) || '宿主拒绝了本次发送');
        }
        return { ok: true, sessionId: targetId };
      },
    };
  }

  let activeHostBridge = null;

  function LessonFence(props) {
    const app = useAppearance(props.appearance, props.hostTheme);
    if (props.streaming) {
      return h('div', {
        className: 'csl-root',
        'data-csl-theme': app.resolvedTheme,
        'data-csl-surface': app.surface,
        'data-csl-sync': app.syncWithHost ? 'true' : 'false',
      }, h('style', null, CSS_FINAL), h('div', { className: 'csl-loading', role: 'status' }, '正在整理讲解…'));
    }
    const data = parseLesson(props.code);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return props.children == null ? h('div', { className: 'csl-loading' }, '讲解卡暂时无法显示，请让导师重新生成本节。') : props.children;
    }
    const normalized = Object.assign({}, data);
    if (data.quiz && Array.isArray(data.quiz.questions)) {
      normalized.quiz = Object.assign({}, data.quiz, { questions: data.quiz.questions.map((q, i) => {
        if (!q || typeof q !== 'object') return { key: 'q' + i, type: 'single', prompt: '', options: [] };
        const next = Object.assign({}, q);
        next.key = 'q' + i + '-' + (next.id || next.key || '');
        const t = String(next.type || (Array.isArray(next.options) && next.options.length ? 'single' : 'text')).toLowerCase();
        next.type = ['multiple', 'multi', 'checkbox'].includes(t)
          ? 'multiple'
          : ['number', 'numeric', 'calc'].includes(t)
            ? 'number'
            : ['text', 'blank', 'fill', 'short', 'short_answer', 'open', 'free'].includes(t)
              ? 'text'
              : 'single';
        return next;
      }) });
    }
    return h(LessonCard, { data: normalized, sessionId: props.sessionId || '', hostBridge: props.hostBridge || activeHostBridge, onSend: props.onSend, appearance: props.appearance, hostTheme: props.hostTheme, sideChatConfig: props.sideChatConfig });
  }

  // ==================== 原生「伴读」首条欢迎消息、隐藏继承历史与主会话顶栏开关 ====================
  const CSS_COMPANION_GREETING = `
[data-course-companion-inherited="true"]{display:none !important}
.csl-companion-greet{
  margin:18px 20px 10px;
  padding:0;
  color:var(--dsw-alias-label-primary,inherit);
  font-size:var(--dsh-content-font-size,14px);
  line-height:1.7;
  font-weight:400;
  letter-spacing:.005em;
  user-select:text;
}
.csl-companion-root{display:flex;flex-direction:column;width:100%;min-width:0;height:100%;min-height:0}
.csl-companion-notice{color:var(--dsw-alias-label-secondary);font-size:var(--dsh-content-font-size-secondary,13px);margin:0;padding:12px 16px}
`;

  const CSS_COMPANION_HEADER_BTN = `
.csl-companion-hbtn{
  appearance:none;
  display:inline-flex;
  align-items:center;
  gap:5px;
  height:26px;
  padding:0 9px;
  border:1px solid var(--dsw-alias-border-subtle,rgba(148,163,184,.24));
  border-radius:var(--dsw-radius-md,8px);
  background:var(--dsw-alias-bg-layer-3,rgba(148,163,184,.08));
  color:var(--dsw-alias-label-primary,inherit);
  font:500 12px/1 system-ui,"Noto Sans SC","Microsoft YaHei UI",sans-serif;
  cursor:pointer;
  white-space:nowrap;
  transition:background .14s,border-color .14s,color .14s;
}
.csl-companion-hbtn:hover{
  background:var(--dsw-alias-interactive-bg-hover,rgba(148,163,184,.18));
  border-color:var(--dsw-alias-border-default,rgba(148,163,184,.4));
}
.csl-companion-hbtn:active{transform:scale(.98)}
.csl-companion-hbtn svg{flex:0 0 auto;opacity:.88}
`;

  function findInheritedDivider(root) {
    if (!root || typeof root.querySelectorAll !== 'function') return null;
    const direct = root.querySelector('[data-inherited-divider],[class*="inherited"],[class*="Inherited"]');
    if (direct && /继承|inherited/i.test(direct.textContent || '')) return direct;
    const nodes = root.querySelectorAll('div,span,p,hr');
    for (let i = nodes.length - 1; i >= 0; i -= 1) {
      const el = nodes[i];
      const txt = (el.textContent || '').trim();
      if (txt.length > 0 && txt.length <= 28 && /以上为继承的历史消息|inherited history|inherited messages/i.test(txt)) {
        const parent = el.parentElement;
        if (parent && parent !== root && (parent.textContent || '').trim() === txt) return parent;
        return el;
      }
    }
    return null;
  }

  function isSafeToHideSibling(el, composer) {
    if (!el || el.nodeType !== 1) return false;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'STYLE' || tag === 'SCRIPT') return false;
    if (el.hasAttribute && el.hasAttribute('data-course-companion-greeting')) return false;
    if (el.querySelector && el.querySelector('[data-course-companion-greeting]')) return false;
    if (composer && (el === composer || (el.contains && el.contains(composer)))) return false;
    if (el.getAttribute && el.getAttribute('role') === 'tablist') return false;
    return true;
  }

  /**
   * 仅在视觉上隐藏「伴读」中「以上为继承的历史消息」分隔线及其之前的继承消息，
   * 保留底层会话继承上下文（维持高缓存命中），且不破坏后续新消息的 React 节点协调。
   */
  function hideInheritedHistory(container, divider) {
    if (!container || !divider || !divider.parentElement) return null;
    const composer = container.querySelector ? container.querySelector('[data-composer-card]') : null;
    let dividerRow = divider;
    while (
      dividerRow.parentElement
      && dividerRow.parentElement !== container
      && !dividerRow.previousElementSibling
      && !dividerRow.nextElementSibling
      && !(composer && dividerRow.parentElement.contains && dividerRow.parentElement.contains(composer))
    ) {
      dividerRow = dividerRow.parentElement;
    }

    const mark = (el) => {
      if (isSafeToHideSibling(el, composer)) {
        el.setAttribute('data-course-companion-inherited', 'true');
      }
    };

    mark(dividerRow);
    // 沿消息列表向上标记分隔线之前的继承消息，并向上跨越纯分组包裹层（止于含输入框的根容器）
    let cur = dividerRow;
    while (cur && cur !== container) {
      let prev = cur.previousElementSibling;
      while (prev) {
        mark(prev);
        prev = prev.previousElementSibling;
      }
      const parent = cur.parentElement;
      if (!parent || parent === container || (composer && parent.contains && parent.contains(composer))) break;
      cur = parent;
    }
    return dividerRow;
  }

  function mountCompanionGreetingNode(container, sessionId, greetingText) {
    if (!container || typeof document === 'undefined') return () => {};
    const text = String(greetingText || COMPANION_GREETING);
    let styleEl = container.querySelector('style[data-course-companion-style]');
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.setAttribute('data-course-companion-style', 'true');
      styleEl.textContent = CSS_COMPANION_GREETING;
      container.prepend(styleEl);
    }

    const ensureNode = () => {
      let node = container.querySelector('[data-course-companion-greeting="' + sessionId + '"]');
      if (!node) {
        node = document.createElement('div');
        node.className = 'csl-companion-greet';
        node.setAttribute('data-course-companion-greeting', sessionId);
        node.setAttribute('role', 'status');
      }
      if (node.textContent !== text) node.textContent = text;
      const divider = findInheritedDivider(container);
      if (divider && divider.parentElement) {
        const dividerRow = hideInheritedHistory(container, divider) || divider;
        if (dividerRow.parentElement && node.parentElement !== dividerRow.parentElement) {
          dividerRow.parentElement.insertBefore(node, dividerRow.nextSibling);
        }
        return;
      }
      if (node.parentElement) return;
      const composer = container.querySelector('[data-composer-card]');
      const composerWrap = composer && composer.parentElement;
      if (composerWrap && composerWrap.parentElement && composerWrap.parentElement === container) {
        container.insertBefore(node, composerWrap);
        return;
      }
      container.appendChild(node);
    };

    ensureNode();
    let observer = null;
    if (typeof MutationObserver === 'function') {
      observer = new MutationObserver(() => {
        observer.disconnect();
        try { ensureNode(); } finally {
          observer.observe(container, { childList: true, subtree: true });
        }
      });
      observer.observe(container, { childList: true, subtree: true });
    }
    return () => {
      if (observer) observer.disconnect();
      const existing = container.querySelector('[data-course-companion-greeting="' + sessionId + '"]');
      if (existing && existing.parentElement) existing.parentElement.removeChild(existing);
      if (container.querySelectorAll) {
        const hiddenEls = container.querySelectorAll('[data-course-companion-inherited]');
        for (let i = 0; i < hiddenEls.length; i += 1) {
          hiddenEls[i].removeAttribute('data-course-companion-inherited');
        }
      }
    };
  }

  // 主会话顶部工具栏的「伴读」打开按钮：关闭伴读后可随时一键重新打开；非学习模式下绝不显示。
  function CompanionHeaderButton(props) {
    const sessionId = props.sessionId || '';
    const preset = typeof props.useProjection === 'function' ? props.useProjection('agentPreset') : props.preset;
    const listed = typeof props.useSessions === 'function'
      ? props.useSessions((s) => s && s.byId && s.byId[sessionId])
      : props.listed;
    const fallbackList = (!listed && hostCtx && typeof hostCtx.get === 'function')
      ? (() => {
          try {
            const svc = hostCtx.get('sessions');
            return svc && svc.list && typeof svc.list.getSnapshot === 'function' ? svc.list.getSnapshot() : null;
          } catch (e) { return null; }
        })()
      : null;
    const resolvedListed = listed || (fallbackList && fallbackList.byId && fallbackList.byId[sessionId]);
    const resolvedPreset = preset ?? getPresetOfSession(fallbackList || { byId: resolvedListed ? { [sessionId]: resolvedListed } : {} }, sessionId);
    if (resolvedPreset !== 'image-enhancement') return null;
    if (resolvedListed && (resolvedListed.origin === 'side' || resolvedListed.origin === 'subagent')) return null;

    return h(React.Fragment || 'span', null,
      h('style', null, CSS_COMPANION_HEADER_BTN),
      h('button', {
        type: 'button',
        className: 'csl-companion-hbtn',
        'data-course-companion-reopen': sessionId,
        title: '打开伴读侧边对话',
        onClick: () => { ensureCompanionOpen(sessionId, { force: true, preset: 'image-enhancement' }); },
      },
        h('svg', { width: 14, height: 14, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true },
          h('rect', { x: 1.5, y: 2.5, width: 13, height: 11, rx: 2, stroke: 'currentColor', strokeWidth: 1.3 }),
          h('line', { x1: 9.5, y1: 2.5, x2: 9.5, y2: 13.5, stroke: 'currentColor', strokeWidth: 1.3 })),
        h('span', null, COMPANION_TITLE)));
  }

  function CompanionGreetingController(props) {
    const sideCfg = useSideChatConfig(props.sideChatConfig);
    const greeting = resolveCompanionGreeting(sideCfg);
    const ref = useRef(null);
    useEffect(() => {
      const el = ref.current;
      if (!el || typeof el.closest !== 'function') return;
      const sideRoot = el.closest('[data-sidechat],[data-course-companion]');
      if (!sideRoot) return;
      return mountCompanionGreetingNode(sideRoot, props.sessionId || 'side', greeting);
    }, [props.sessionId, greeting]);
    return h('span', {
      ref,
      hidden: true,
      'data-course-companion-greeting-anchor': props.sessionId || '',
      'data-greeting-text': greeting,
    });
  }

  function CompanionAutoOpener(props) {
    const sideCfg = useSideChatConfig(props.sideChatConfig);
    const prevRunning = useRef(Boolean(props.running));
    useEffect(() => {
      const wasRunning = prevRunning.current;
      prevRunning.current = Boolean(props.running);
      if (sideCfg.enabled === false) return;
      if (!props.sessionId) return;
      // 刚打开已有学习会话，或第一轮讲解刚结束（running: true -> false）时自动弹出原生「伴读」
      if (!props.running || wasRunning) {
        ensureCompanionOpen(props.sessionId, { preset: 'image-enhancement' });
      }
    }, [props.sessionId, Boolean(props.running), sideCfg.enabled]);
    return h('span', { hidden: true, 'data-course-companion-auto': props.sessionId || '' });
  }

  // 严格门控：仅在学习模式（image-enhancement）生效；非学习模式下返回 null，绝不显示「伴读」。
  function CompanionSlot(props) {
    const preset = typeof props.useProjection === 'function' ? props.useProjection('agentPreset') : props.preset;
    const listed = typeof props.useSessions === 'function' ? props.useSessions((s) => s && s.byId && s.byId[props.sessionId]) : props.listed;
    const resolvedPreset = preset ?? (listed && listed.projectionValues && listed.projectionValues.agentPreset);
    if (resolvedPreset !== 'image-enhancement') return null;
    if (listed && listed.origin === 'subagent') return null;
    if (listed && listed.origin === 'side') {
      return h(CompanionGreetingController, { sessionId: props.sessionId, sideChatConfig: props.sideChatConfig });
    }
    return h(CompanionAutoOpener, { sessionId: props.sessionId, running: Boolean(listed && listed.running), sideChatConfig: props.sideChatConfig });
  }

  function CompanionFallbackChatView({ renderSlot }) {
    return h(React.Fragment || 'div', null, renderSlot('conversation.session', { view: 'chat' }));
  }
  const ignoreCompanionWorkspacePick = () => Promise.resolve();
  function CompanionFallbackConversation({ useSession, renderFactorySlot }) {
    const phase = useSession((session) => (session && session.openState === 'loading' ? 'settling' : 'active'));
    return renderFactorySlot('conversation.content', {
      variant: 'embedded',
      phase,
      hero: false,
      onWorkspaceSelected: ignoreCompanionWorkspacePick,
    }, { slots: { views: CompanionFallbackChatView } });
  }
  function CompanionFallbackTab({ useResource, useTabInfo, SessionProvider, renderSlot }) {
    const { tab } = useTabInfo();
    const resource = useResource(tab.contentId);
    return h('div', { className: 'csl-companion-root', 'data-course-companion': '', 'data-sidechat': '', 'data-sidebar-chat': '' },
      h('style', null, CSS_COMPANION_GREETING),
      resource.value === undefined
        ? h('p', { className: 'csl-companion-notice', role: resource.status === 'failed' ? 'alert' : 'status' },
            resource.status === 'failed' ? '无法打开伴读对话' : '正在打开伴读…')
        : h(SessionProvider, { session: resource.value }, renderSlot('course-companion.conversation', {})));
  }
  function CompanionFallbackTitle() {
    return h('span', null, COMPANION_TITLE);
  }
  function createFallbackCompanionResourceProvider(sessions) {
    return {
      protocol: 'course-companion',
      async *open(address, { signal }) {
        const id = parseFallbackCompanionAddress(address);
        if (!id || !sessions || typeof sessions.retain !== 'function') {
          yield { ok: false, error: new Error('companion: invalid resource address') };
          return;
        }
        if (signal && signal.aborted) return;
        let ref;
        try {
          ref = sessions.retain(id, { source: 'course-companion', facets: { conversation: true }, signal });
        } catch (error) {
          yield { ok: false, error };
          return;
        }
        try {
          yield { ok: true, value: ref };
          await new Promise((resolve) => {
            if (signal && signal.aborted) resolve();
            else if (signal && typeof signal.addEventListener === 'function') signal.addEventListener('abort', () => resolve(), { once: true });
          });
        } finally {
          if (ref && typeof ref.release === 'function') ref.release();
        }
      },
    };
  }

  // ==================== v3.24 重新设计的「学习模式」设置界面 ====================
  // 适配 DSH 原生主题 / 深色 / 浅色 / 透明主题，无横向溢出，支持 125%–175% Windows 缩放。
  const CSS_SETTINGS = `
.csl-set{
  --cs-fg:var(--dsw-alias-label-primary,inherit);
  --cs-muted:var(--dsw-alias-label-secondary,color-mix(in srgb,currentColor 66%,transparent));
  --cs-border:var(--dsw-alias-border-subtle,rgba(128,136,146,.26));
  --cs-surface:var(--dsw-alias-bg-layer-3,rgba(128,136,146,.075));
  --cs-surface-2:var(--dsw-alias-bg-layer-2,rgba(128,136,146,.045));
  --cs-hover:var(--dsw-alias-interactive-bg-hover,rgba(128,136,146,.13));
  --cs-accent:#3488e8;
  --cs-ok:#2ea67a;
  --cs-warn:#d99438;
  --cs-err:#dc5665;
  display:flex;flex-direction:column;gap:0;width:100%;max-width:100%;min-width:0;
  color:var(--cs-fg);font:14px/1.6 system-ui,"Noto Sans SC","Microsoft YaHei UI",sans-serif;
  box-sizing:border-box;overflow-x:hidden;container-type:inline-size;
}
.csl-set *,.csl-set *:before,.csl-set *:after{box-sizing:border-box}
.csl-set-header{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:0 0 14px;border-bottom:1px solid var(--cs-border)}
.csl-set-title{margin:0;font-size:19px;font-weight:700;line-height:1.35;letter-spacing:-.01em}
.csl-set-lead{margin:4px 0 0;color:var(--cs-muted);font-size:13px;line-height:1.58}
.csl-set-ver{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;border:1px solid var(--cs-border);background:var(--cs-surface);color:var(--cs-muted);font-size:11.5px;font-weight:600;white-space:nowrap}

.csl-set-shell{display:grid;grid-template-columns:168px minmax(0,1fr);gap:18px;padding:16px 0 12px;min-width:0;align-items:start}
.csl-set-nav{display:flex;flex-direction:column;gap:3px;position:sticky;top:0;min-width:0}
.csl-set-nav-btn{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 11px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--cs-muted);font:inherit;font-size:13.2px;font-weight:500;text-align:left;cursor:pointer;transition:background .14s,color .14s,border-color .14s;min-width:0}
.csl-set-nav-btn:hover{background:var(--cs-hover);color:var(--cs-fg)}
.csl-set-nav-btn.is-active{background:color-mix(in srgb,var(--cs-accent) 14%,transparent);border-color:color-mix(in srgb,var(--cs-accent) 32%,transparent);color:var(--cs-fg);font-weight:650}
.csl-set-nav-btn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.csl-set-nav-badge{flex:0 0 auto;padding:0 6px;border-radius:999px;background:var(--cs-surface);color:var(--cs-muted);font-size:11px;line-height:1.6;font-variant-numeric:tabular-nums}

.csl-set-main{display:flex;flex-direction:column;gap:18px;min-width:0;max-width:100%}
.csl-set-group{display:flex;flex-direction:column;gap:0;border:1px solid var(--cs-border);border-radius:12px;background:var(--cs-surface-2);overflow:hidden;min-width:0}
.csl-set-group-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid var(--cs-border);background:var(--cs-surface)}
.csl-set-group-title{margin:0;font-size:14.5px;font-weight:650;line-height:1.4}
.csl-set-group-desc{margin:2px 0 0;color:var(--cs-muted);font-size:12.5px;line-height:1.5}
.csl-set-group-body{padding:6px 16px 14px;display:flex;flex-direction:column;gap:0;min-width:0}

/* ChatGPT 风格设置行：左名称+简介，右控件 */
.csl-set-item{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:12px 0;border-bottom:1px solid var(--cs-border);min-width:0}
.csl-set-item:last-child{border-bottom:0;padding-bottom:4px}
.csl-set-item-col{flex-direction:column;align-items:stretch;gap:8px}
.csl-set-item-text{flex:1 1 auto;min-width:0}
.csl-set-item-label{display:block;font-size:13.8px;font-weight:600;line-height:1.45;color:var(--cs-fg);overflow-wrap:anywhere}
.csl-set-item-desc{display:block;margin-top:2px;font-size:12.3px;line-height:1.55;color:var(--cs-muted);overflow-wrap:anywhere}
.csl-set-item-ctrl{flex:0 0 auto;display:flex;align-items:center;gap:8px;max-width:100%}

/* 胶囊下拉、开关、数字输入、文本框 */
.csl-pill-select{appearance:auto;min-width:116px;max-width:220px;padding:6px 12px;border:1px solid var(--cs-border);border-radius:999px;background:var(--cs-surface);color:var(--cs-fg);font:inherit;font-size:13px;font-weight:500;cursor:pointer;outline:none;transition:border-color .14s,background .14s}
.csl-pill-select:hover,.csl-pill-select:focus{border-color:var(--cs-accent);background:var(--cs-hover)}
.csl-set-input,.csl-set-textarea,.csl-set-select{width:100%;max-width:100%;padding:7px 11px;border:1px solid var(--cs-border);border-radius:9px;background:var(--cs-surface);color:var(--cs-fg);font:inherit;font-size:13.3px;line-height:1.55;outline:none;transition:border-color .14s}
.csl-set-input:focus,.csl-set-textarea:focus,.csl-set-select:focus{border-color:var(--cs-accent)}
.csl-set-textarea{resize:vertical;min-height:92px}
.csl-num-ctrl{width:96px;text-align:right;font-variant-numeric:tabular-nums}

/* 现代开关 */
.csl-switch{position:relative;display:inline-flex;align-items:center;width:40px;height:22px;flex:0 0 auto;cursor:pointer}
.csl-switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}
.csl-switch-track{width:40px;height:22px;border-radius:999px;background:rgba(128,136,146,.34);border:1px solid var(--cs-border);transition:background .16s,border-color .16s;position:relative}
.csl-switch-track:after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#ffffff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .16s}
.csl-switch input:checked+.csl-switch-track{background:var(--cs-accent);border-color:var(--cs-accent)}
.csl-switch input:checked+.csl-switch-track:after{transform:translateX(18px)}
.csl-switch input:disabled+.csl-switch-track{opacity:.45;cursor:not-allowed}

/* 人设卡片网格 */
.csl-persona-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:9px;padding:10px 0 4px}
.csl-persona-card{appearance:none;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px 12px;border:1px solid var(--cs-border);border-radius:10px;background:var(--cs-surface);color:var(--cs-fg);font:inherit;text-align:left;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s;min-width:0}
.csl-persona-card:hover{border-color:color-mix(in srgb,var(--cs-accent) 55%,transparent);background:var(--cs-hover)}
.csl-persona-card.is-active{border-color:var(--cs-accent);background:color-mix(in srgb,var(--cs-accent) 13%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--cs-accent) 40%,transparent)}
.csl-persona-name{font-size:13.5px;font-weight:650;line-height:1.35;display:flex;align-items:center;gap:6px;width:100%;justify-content:space-between}
.csl-persona-tag{font-size:11.8px;color:var(--cs-muted);line-height:1.45;overflow-wrap:anywhere}

/* 按钮与徽章 */
.csl-btn{appearance:none;display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:6px 13px;border:1px solid var(--cs-border);border-radius:8px;background:var(--cs-surface);color:var(--cs-fg);font:inherit;font-size:13px;font-weight:550;cursor:pointer;white-space:nowrap;transition:background .14s,border-color .14s,opacity .14s}
.csl-btn:hover:not(:disabled){background:var(--cs-hover);border-color:color-mix(in srgb,var(--cs-fg) 35%,transparent)}
.csl-btn:disabled{opacity:.48;cursor:not-allowed}
.csl-btn-primary{background:var(--cs-accent);border-color:var(--cs-accent);color:#fff}
.csl-btn-primary:hover:not(:disabled){background:#2778d6;border-color:#2778d6}
.csl-btn-danger{color:var(--cs-err);border-color:color-mix(in srgb,var(--cs-err) 35%,transparent)}
.csl-btn-danger:hover:not(:disabled){background:color-mix(in srgb,var(--cs-err) 12%,transparent)}
.csl-btn-sm{padding:4px 10px;font-size:12px;border-radius:7px}

.csl-badge{display:inline-flex;align-items:center;padding:1px 7px;border-radius:999px;font-size:11px;font-weight:600;line-height:1.6;border:1px solid var(--cs-border);background:var(--cs-surface);color:var(--cs-muted);white-space:nowrap}
.csl-badge-ok{color:var(--cs-ok);border-color:color-mix(in srgb,var(--cs-ok) 35%,transparent);background:color-mix(in srgb,var(--cs-ok) 11%,transparent)}
.csl-badge-warn{color:var(--cs-warn);border-color:color-mix(in srgb,var(--cs-warn) 35%,transparent);background:color-mix(in srgb,var(--cs-warn) 11%,transparent)}
.csl-badge-err{color:var(--cs-err);border-color:color-mix(in srgb,var(--cs-err) 35%,transparent);background:color-mix(in srgb,var(--cs-err) 11%,transparent)}
.csl-badge-accent{color:var(--cs-accent);border-color:color-mix(in srgb,var(--cs-accent) 35%,transparent);background:color-mix(in srgb,var(--cs-accent) 11%,transparent)}

/* 技能、记忆、偏好、OCR 列表卡片 */
.csl-toolbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 0 8px}
.csl-toolbar .csl-set-input{flex:1 1 160px;min-width:120px}
.csl-card-list{display:flex;flex-direction:column;gap:8px;padding:6px 0 4px}
.csl-list-card{display:flex;flex-direction:column;gap:7px;padding:11px 13px;border:1px solid var(--cs-border);border-radius:10px;background:var(--cs-surface);min-width:0}
.csl-list-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}
.csl-list-card-info{flex:1 1 auto;min-width:0}
.csl-list-card-title{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:13.5px;font-weight:650;line-height:1.4}
.csl-list-card-desc{margin:3px 0 0;color:var(--cs-muted);font-size:12.3px;line-height:1.52;overflow-wrap:anywhere}
.csl-list-card-meta{display:flex;align-items:center;gap:6px 10px;flex-wrap:wrap;font-size:11.8px;color:var(--cs-muted);overflow-wrap:anywhere}
.csl-detail-pre{margin:6px 0 0;padding:10px 12px;border-radius:8px;border:1px solid var(--cs-border);background:var(--cs-surface-2);font:12px/1.55 "Cascadia Mono",Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow-y:auto}

/* Token 预估条 */
.csl-token-bar-wrap{height:6px;border-radius:999px;background:var(--cs-surface);overflow:hidden;margin-top:4px}
.csl-token-bar-fill{height:100%;border-radius:999px;background:var(--cs-accent)}

/* 底部操作栏 */
.csl-set-footer{position:sticky;bottom:0;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 0 4px;margin-top:8px;border-top:1px solid var(--cs-border);background:var(--dsw-alias-bg-layer-2,transparent);backdrop-filter:blur(8px)}
.csl-set-footer-left,.csl-set-footer-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.csl-set-banner{padding:10px 13px;border-radius:10px;font-size:12.6px;line-height:1.55;margin-top:10px;border:1px solid var(--cs-border);background:var(--cs-surface)}
.csl-set-banner.is-ok{border-color:color-mix(in srgb,var(--cs-ok) 40%,transparent);background:color-mix(in srgb,var(--cs-ok) 10%,transparent)}
.csl-set-banner.is-err{border-color:color-mix(in srgb,var(--cs-err) 40%,transparent);background:color-mix(in srgb,var(--cs-err) 10%,transparent);color:var(--cs-err)}
.csl-set-muted{color:var(--cs-muted)}
.csl-set-error{color:var(--cs-err)}

/* 响应式：中等宽度（如 DSH 默认 560px 设置面板）用顶部紧凑选项卡，仍保留 ChatGPT 式左文右控布局；极窄窗口才纵向堆叠 */
@container (max-width:660px){
  .csl-set-shell{grid-template-columns:minmax(0,1fr);gap:12px}
  .csl-set-nav{position:static;flex-direction:row;flex-wrap:wrap;gap:6px;padding-bottom:10px;border-bottom:1px solid var(--cs-border)}
  .csl-set-nav-btn{width:auto;padding:5px 10px;font-size:12.5px}
}
@container (max-width:410px){
  .csl-set-item{flex-direction:column;align-items:stretch;gap:8px}
  .csl-set-item-ctrl{justify-content:flex-start}
  .csl-pill-select{max-width:100%}
}

/* 外观与主题卡片 + 实时预览 */
.csl-theme-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;padding:10px 0 6px}
.csl-theme-card{appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;padding:14px 10px;border:1px solid var(--cs-border);border-radius:12px;background:var(--cs-surface);color:var(--cs-fg);font:inherit;text-align:center;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s}
.csl-theme-card:hover{border-color:color-mix(in srgb,var(--cs-accent) 55%,transparent);background:var(--cs-hover)}
.csl-theme-card.is-active{border-color:var(--cs-accent);background:color-mix(in srgb,var(--cs-accent) 13%,transparent);box-shadow:0 0 0 1px color-mix(in srgb,var(--cs-accent) 42%,transparent)}
.csl-theme-icon{font-size:18px;line-height:1.1}
.csl-theme-name{font-size:13.5px;font-weight:650;line-height:1.3}
.csl-theme-sub{font-size:11.5px;color:var(--cs-muted);line-height:1.35}
.csl-preview-stage{margin-top:8px;padding:14px;border-radius:12px;border:1px solid var(--cs-border);background:radial-gradient(circle at 18% 22%,rgba(45,155,196,.42),transparent 54%),radial-gradient(circle at 84% 78%,rgba(124,92,214,.36),transparent 56%),linear-gradient(135deg,#0d2436 0%,#0b1a29 52%,#112233 100%);overflow:hidden}
.csl-preview-stage.is-light-bg{background:radial-gradient(circle at 18% 22%,rgba(125,211,252,.52),transparent 54%),radial-gradient(circle at 84% 78%,rgba(196,181,253,.46),transparent 56%),linear-gradient(135deg,#e6f2fa 0%,#f4f7fb 52%,#edf2fb 100%)}
.csl-preview-card{border-radius:12px;padding:14px 16px;transition:background .18s,color .18s,border-color .18s}
.csl-preview-card[data-csl-surface="transparent"]{background:transparent}
.csl-preview-card[data-csl-surface="solid"][data-csl-theme="dark"]{background:#181818;color:#ececec}
.csl-preview-card[data-csl-surface="solid"][data-csl-theme="light"]{background:#ffffff;color:#1f242b;border:1px solid rgba(15,23,42,.1)}
.csl-preview-card[data-csl-theme="dark"]{color:#ececec}
.csl-preview-card[data-csl-theme="light"]{color:#1f242b}
.csl-preview-eyebrow{font-size:11px;font-weight:650;letter-spacing:.08em;color:#32a8cc;margin-bottom:4px}
.csl-preview-card[data-csl-theme="light"] .csl-preview-eyebrow{color:#0e7c99}
.csl-preview-title{font-size:16px;font-weight:700;margin:0 0 6px}
.csl-preview-inner{margin-top:8px;padding:10px 12px;border-radius:10px;font-size:12.5px;display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid rgba(255,255,255,.12);background:rgba(22,28,36,.52);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.csl-preview-card[data-csl-surface="solid"][data-csl-theme="dark"] .csl-preview-inner{background:#1f2429;backdrop-filter:none}
.csl-preview-card[data-csl-theme="light"] .csl-preview-inner{border-color:rgba(15,23,42,.11);background:rgba(255,255,255,.76)}
.csl-preview-card[data-csl-surface="solid"][data-csl-theme="light"] .csl-preview-inner{background:#f4f7fa;backdrop-filter:none}
@container (max-width:440px){.csl-theme-grid{grid-template-columns:minmax(0,1fr)}}
`;

  const FALLBACK_PERSONAS = [
    { id: 'default', name: '默认导师', tagline: '平衡严谨性、易懂性和互动性' },
    { id: 'friendly', name: '亲和友善', tagline: '耐心讲解，适当鼓励' },
    { id: 'rigorous', name: '严谨教授', tagline: '强调定义、条件、推导和逻辑' },
    { id: 'humorous', name: '幽默风趣', tagline: '使用有趣的比喻和生活实例' },
    { id: 'concise', name: '简洁高效', tagline: '直接讲重点，减少冗余' },
    { id: 'socratic', name: '苏格拉底式', tagline: '通过提问引导用户自行思考' },
    { id: 'exam', name: '应试冲刺', tagline: '强调考点、解题技巧和易错点' },
    { id: 'beginner', name: '零基础辅导', tagline: '补充前置知识，循序渐进' },
    { id: 'strict_coach', name: '严格教练', tagline: '主动指出错误，要求独立完成练习' },
  ];
  const FALLBACK_STYLE_DIMS = [
    { key: 'warmth', label: '亲切程度', description: '选择回复语气的亲和友善程度' },
    { key: 'enthusiasm', label: '热情程度', description: '选择讲解时的投入感与活力' },
    { key: 'emoji', label: '表情符号使用频率', description: '选择在回复中使用表情符号的频率' },
    { key: 'detail', label: '回答详细程度', description: '选择讲解的展开深度和信息量' },
    { key: 'terminology', label: '专业术语使用程度', description: '在通俗表达与标准学科术语之间调节' },
    { key: 'everydayExamples', label: '生活化举例频率', description: '是否多用日常场景和类比解释抽象概念' },
    { key: 'visuals', label: '可视化讲解频率', description: '在纯文字讲解与多图解/交互演示之间调节' },
    { key: 'headingsLists', label: '标题和列表使用频率', description: '选择结构化小标题与要点的使用程度' },
    { key: 'proactiveQuestions', label: '主动提问频率', description: '选择讲解中抛出检查题或反问的频率' },
    { key: 'encouragement', label: '鼓励与反馈程度', description: '选择答对或卡壳时给予正向鼓励的程度' },
    { key: 'derivationDetail', label: '推导过程详细程度', description: '选择公式与解题步骤的展开细致程度' },
  ];
  const FALLBACK_FLOWS = [
    { id: 'auto', label: '自动安排', description: '由导师按知识点特点灵活决定顺序' },
    { id: 'concept_first', label: '先讲概念，再讲例题', description: '先立清定义与核心机制，再用算例验证' },
    { id: 'example_first', label: '先举例，再总结概念', description: '从直观现象或小数字算例切入，再提炼规律' },
    { id: 'question_first', label: '先提出问题，让用户尝试', description: '先抛出问题和已知条件引导预测，再揭示解法' },
  ];

  // One saved study.dynamic flag for all learning composers and the settings page.
  let HostSwitch;
  try { HostSwitch = require('@deepseek-ai/dsh-client-ui-primitives/client').Switch; } catch { /* older desktop */ }
  const depthSubscribers = new Set();
  let depthState = { auto:null, pending:false, error:'' };
  let depthRead, depthRevision = 0;
  function updateDepth(patch) {
    depthState = { ...depthState, ...patch };
    for (const notify of depthSubscribers) notify(depthState);
  }
  function acceptDepth(values) {
    if (typeof values?.study?.dynamic !== 'boolean') return;
    ++depthRevision;
    updateDepth({ auto:values.study.dynamic, pending:false, error:'' });
  }
  async function readDepth() {
    if (depthRead || depthState.pending) return;
    if (depthState.auto == null && APPEARANCE_STATE.promise) {
      await APPEARANCE_STATE.promise;
      if (depthRead || depthState.pending || depthState.auto != null) return;
    }
    const rev = depthRevision;
    depthRead = true;
    try {
      const res = await fetch('/course-studio/api/settings',{ credentials:'same-origin',cache:'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (typeof data.values?.study?.dynamic !== 'boolean') throw Error();
      if (rev === depthRevision) acceptDepth(data.values);
    } catch {
      if (rev === depthRevision) updateDepth({error:'读取失败，请重新打开菜单。'});
    } finally { depthRead = false; }
  }
  async function saveDepth(auto) {
    if (depthState.pending || depthState.auto == null) return;
    ++depthRevision;
    updateDepth({pending:true,error:''});
    try {
      const res = await fetch('/course-studio/api/settings',{method:'POST',credentials:'same-origin',
        headers:{'Content-Type':'application/json'},body:JSON.stringify({study:{dynamic:auto}})});
      if (!res.ok) throw Error();
      const data = await res.json();
      if (data.values?.study?.dynamic !== auto) throw Error();
      acceptDepth(data.values);
    } catch { updateDepth({pending:false,error:'保存失败，已保留原设置。请重试。'}); }
  }
  function useDepth(menu) {
    const [state,setState] = useState(depthState);
    useEffect(()=>{
      depthSubscribers.add(setState);
      setState(depthState);
      if (menu || depthState.auto == null) readDepth();
      return ()=>depthSubscribers.delete(setState);
    },[]);
    return state;
  }
  // DSH exposes an options slot, but owns the two preceding buttons and the
  // closed trigger. Change only the effort presentation within this composer.
  // Keep native listeners, provider selection and the last manual effort intact.
  function bindEffort(container, menu, display = '自动') {
    if (!container) return;
    let undo = ()=>{};
    let current;
    const observer = new MutationObserver(refresh);
    function refresh() {
      observer.disconnect();
      const button = menu
        ? container.querySelector('button[role="menuitem"] [data-model-id]')?.closest('button')?.nextElementSibling
        : container.querySelector('button[aria-haspopup="menu"] [data-model-id]')?.closest('button');
      const value = button?.querySelector(menu ? '[class*="_cellValue"]' : '[class*="_triggerEffort"]');
      if (value !== current || value?.textContent !== display || (menu && !button?.disabled)) {
        undo();
        current = value;
        undo = ()=>{};
        if (value && value.childNodes.length===1 && value.firstChild.nodeType===3 &&
            (!menu || (button.matches('button[role="menuitem"]') && !button.hasAttribute('data-model-menu-pane')))) {
          const node = value.firstChild, original = node.data;
          const arrow = menu && button.querySelector('[class*="_cellChevron"]');
          const previous = new Map();
          function mark(name,text) {
            previous.set(name,[button.getAttribute(name),text]);
            button.setAttribute(name,text);
          }
          if (menu) {
            mark('disabled','');
            mark('aria-label','推理等级，'+display);
            if (arrow) arrow.style.display='none';
          } else {
            for (const name of ['title','aria-label']) {
              const label = button.getAttribute(name);
              if (label?.endsWith(original)) mark(name,label.slice(0,-original.length)+display);
            }
          }
          node.data=display;
          undo=()=>{
            if (node.data===display) node.data=original;
            if (arrow) arrow.style.removeProperty('display');
            for (const [name,[old,label]] of previous) {
              if (button.getAttribute(name)===label) {
                if (old==null) button.removeAttribute(name);
                else button.setAttribute(name,old);
              }
            }
          };
        }
      }
      observer.observe(container,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']});
    }
    refresh();
    return ()=>{observer.disconnect();undo();};
  }
  const depthCss = `
    .csl-depth-row{position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;
      min-height:34px;padding:0 8px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-md,8px)}
    .csl-depth-row .csl-depth-control{position:static;flex:none}
    .csl-depth-control:after{content:"";position:absolute;inset:0;border-radius:var(--dsw-radius-md,8px)}
    .csl-depth-row:has(button:enabled:hover){background:var(--dsw-alias-interactive-bg-hover)}
    .csl-depth-hint{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;margin:0;padding:0 8px 5px;overflow-wrap:anywhere}
    .csl-depth-fallback{width:30px;height:18px;border:none;padding:2px;background:#878e9b;border-radius:10px;cursor:pointer}
    .csl-depth-fallback:before{content:"";display:block;width:14px;height:14px;background:white;border-radius:50%}
    .csl-depth-fallback[aria-checked=true]{background:var(--dsw-alias-primary-default,#3488e8)}
    .csl-depth-fallback[aria-checked=true]:before{transform:translateX(12px)}
  `;
  function DepthControl({menu,locked}) {
    const {auto,pending,error}=useDepth(menu);
    const ref=useRef(null);
    const hintId=React.useId();
    React.useLayoutEffect(()=>{
      if (auto === true || (menu && auto == null && !error)) return bindEffort(ref.current?.closest(menu?'[data-model-menu]':'[data-composer-card]'),menu);
    },[auto,menu,error]);
    if (!menu) return h('span',{ref,hidden:true});
    const disabled=locked || pending || auto==null;
    const label='自动思考深度';
    return h('div',{ref,'data-course-depth':''},h('style',null,depthCss),
      h('div',{className:'csl-depth-row'},h('span',null,label),
        HostSwitch ? h(HostSwitch,{label,className:'csl-depth-control',checked:!!auto,disabled,onChange:saveDepth,describedBy:hintId})
          : h('button',{type:'button',role:'switch',className:'csl-depth-control csl-depth-fallback','aria-label':label,
            'aria-checked':!!auto,'aria-describedby':hintId,disabled,onClick:()=>saveDepth(!auto)})),
      h('p',{className:'csl-depth-hint',id:hintId,'aria-live':'polite'},
        error || (auto==null?'正在读取学习设置…':auto?'按任务自动调整，关闭后可手选。':'可在上方手动选择推理等级。')));
  }
  function CompanionDepth({menu}) {
    const { reasoningMode } = useSideChatConfig();
    const { auto } = useDepth(menu);
    const ref = useRef(null);
    const display = reasoningMode === 'auto' ? (auto ? '自动轻量' : '') :
      ({ low:'低档', medium:'中档' }[reasoningMode] || '');
    React.useLayoutEffect(() => {
      if (display) return bindEffort(ref.current?.closest(menu?'[data-model-menu]':'[data-composer-card]'), menu, display);
    }, [display,menu]);
    return h('span', {ref, hidden:!menu, className:'csl-depth-hint'},
      menu && (display ? '伴读策略为' + display + '，可在学习模式设置中调整。' : '伴读使用当前手动推理档位。'));
  }
  function DepthSlot(props) {
    const preset=props.useProjection('agentPreset');
    const listed=props.useSessions(s=>s.byId[props.sessionId]);
    if ((preset ?? listed?.projectionValues?.agentPreset)!=='image-enhancement' || listed?.origin==='subagent') return null;
    if (listed?.origin === 'side') return h(CompanionDepth,{menu:props.menu});
    return h(DepthControl,{menu:props.menu,locked:props.locked});
  }
  function DepthOption(props) { return h(DepthSlot,{...props,menu:true}); }
  function DepthTrigger(props) { return h(DepthSlot,{...props,menu:false}); }


  const SETTINGS_SECTIONS = [
    { id: 'persona', label: '导师个性化' },
    { id: 'depth', label: '自动思考深度' },
    { id: 'appearance', label: '外观与主题' },
    { id: 'teaching', label: '教学与讲义偏好' },
    { id: 'skills', label: '技能管理' },
    { id: 'memory', label: '记忆与上下文管理' },
    { id: 'ocr', label: 'OCR 识别配置' },
    { id: 'retrieval', label: '知识库与检索' },
    { id: 'advanced', label: '高级设置' },
  ];

  function ToggleSwitch({ checked, disabled, label, onChange }) {
    return h('label', { className: 'csl-switch', 'aria-label': label },
      h('input', { type: 'checkbox', checked: !!checked, disabled: !!disabled, onChange: (e) => onChange(e.target.checked) }),
      h('span', { className: 'csl-switch-track', 'aria-hidden': true }));
  }

  function SettingRow({ label, desc, control, column = false }) {
    return h('div', { className: 'csl-set-item' + (column ? ' csl-set-item-col' : '') },
      h('div', { className: 'csl-set-item-text' },
        h('span', { className: 'csl-set-item-label' }, label),
        desc ? h('span', { className: 'csl-set-item-desc' }, desc) : null),
      h('div', { className: 'csl-set-item-ctrl' }, control));
  }

  function LessonSettingsPage(props) {
    const initialTab = props && props.initialSection ? props.initialSection : 'persona';
    const [section, setSection] = useState(initialTab);
    const [snap, setSnap] = useState(props && props.initialData ? { state: 'ready', error: '' } : { state: 'loading', error: '' });
    const [savedValues, setSavedValues] = useState(props && props.initialData ? props.initialData.values : null);
    const [draft, setDraft] = useState(props && props.initialData ? props.initialData.values : null);
    useEffect(()=>{
      let last=depthState.auto;
      const sync=({auto,pending,error})=>{
        if (auto==null || pending || error || auto===last) return;
        last=auto;
        const merge=values=>values?.study && values.study.dynamic!==auto
          ? {...values,study:{...values.study,dynamic:auto}} : values;
        setSavedValues(merge);
        setDraft(merge);
      };
      depthSubscribers.add(sync);
      return ()=>depthSubscribers.delete(sync);
    },[]);
    const [meta, setMeta] = useState((props && props.initialData && props.initialData.meta) || {});
    const [save, setSave] = useState({ state: 'idle', message: '', hints: null });

    // 子面板异步数据
    const [skillsData, setSkillsData] = useState((props && props.initialSkills) || { loading: false, items: [], error: '' });
    const [skillQuery, setSkillQuery] = useState('');
    const [skillFilter, setSkillFilter] = useState('all');
    const [expandedSkill, setExpandedSkill] = useState('');

    const [providersData, setProvidersData] = useState((props && props.initialProviders) || { loading: false, builtinModules: [], providers: [], canInspectLiveHost: false, error: '' });
    const [ocrStatus, setOcrStatus] = useState((props && props.initialOcr) || { loading: false, gpu: null, engines: [], error: '' });
    const [ocrTest, setOcrTest] = useState({ running: false, result: null });
    const [ocrInstall, setOcrInstall] = useState({ running: false, result: null });
    const [contextPreview, setContextPreview] = useState((props && props.initialPreview) || { loading: false, totalTokens: 0, items: [], error: '' });
    const [updateInfo, setUpdateInfo] = useState((props && props.initialUpdate) || { loading: false, data: null, error: '' });

    // 自定义人设编辑器状态
    const [editingPersona, setEditingPersona] = useState(null);
    // 聊天偏好编辑/新增状态
    const [newPrefRule, setNewPrefRule] = useState('');
    const [newPrefScope, setNewPrefScope] = useState('global');
    const [newPrefCourse, setNewPrefCourse] = useState('');

    const loadSkills = () => {
      if (props && props.initialSkills) return;
      setSkillsData((prev) => Object.assign({}, prev, { loading: true, error: '' }));
      fetch('/course-studio/api/skills', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((data) => setSkillsData({ loading: false, items: data.skills || [], error: '' }))
        .catch((err) => setSkillsData({ loading: false, items: [], error: String((err && err.message) || err) }));
    };

    const loadProviders = () => {
      if (props && props.initialProviders) return;
      setProvidersData((prev) => Object.assign({}, prev, { loading: true, error: '' }));
      fetch('/course-studio/api/context-providers', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((data) => setProvidersData({ loading: false, builtinModules: data.builtinModules || [], providers: data.providers || [], canInspectLiveHost: !!data.canInspectLiveHost, error: '' }))
        .catch((err) => setProvidersData({ loading: false, builtinModules: [], providers: [], canInspectLiveHost: false, error: String((err && err.message) || err) }));
    };

    const loadOcrStatus = () => {
      if (props && props.initialOcr) return;
      setOcrStatus((prev) => Object.assign({}, prev, { loading: true, error: '' }));
      fetch('/course-studio/api/ocr/status', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((data) => setOcrStatus({ loading: false, gpu: data.gpu || null, engines: data.engines || [], recommendedEngine: data.recommendedEngine || null, error: '' }))
        .catch((err) => setOcrStatus({ loading: false, gpu: null, engines: [], error: String((err && err.message) || err) }));
    };

    const loadContextPreview = (overrideSettings) => {
      if (props && props.initialPreview) return;
      setContextPreview((prev) => Object.assign({}, prev, { loading: true, error: '' }));
      fetch('/course-studio/api/context-preview', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(overrideSettings || draft || {}),
      })
        .then(async (r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((data) => setContextPreview({ loading: false, totalTokens: data.totalTokens || 0, items: data.items || [], error: '' }))
        .catch((err) => setContextPreview({ loading: false, totalTokens: 0, items: [], error: String((err && err.message) || err) }));
    };

    const loadUpdateCheck = (force = false) => {
      if (props && props.initialUpdate && !force) return;
      setUpdateInfo((prev) => Object.assign({}, prev, { loading: true, error: '' }));
      const url = force ? '/course-studio/api/update-check?force=1' : '/course-studio/api/update-check';
      fetch(url, { credentials: 'same-origin', cache: 'no-store' })
        .then(async (r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then((data) => {
          UPDATE_STATE.loaded = true;
          UPDATE_STATE.data = data;
          setUpdateInfo({ loading: false, data, error: data && data.error ? data.error : '' });
        })
        .catch((err) => setUpdateInfo({ loading: false, data: null, error: String((err && err.message) || err) }));
    };

    useEffect(() => {
      if (props && props.initialData) return;
      let alive = true;
      fetch('/course-studio/api/settings', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (response) => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
        .then((data) => {
          if (!alive) return;
          acceptDepth(data.values);
          setSavedValues(data.values || {});
          setDraft(data.values || {});
          if (data && data.values && data.values.appearanceConfig) setAppearanceConfig(data.values.appearanceConfig);
          setMeta(data.meta || {});
          setSnap({ state: 'ready', error: '' });
        })
        .catch((error) => { if (!alive) return; setSnap({ state: 'error', error: String((error && error.message) || error) }); });
      return () => { alive = false; };
    }, []);

    useEffect(() => {
      if (snap.state !== 'ready') return;
      if (!updateInfo.data && !updateInfo.loading && !(props && props.initialUpdate)) loadUpdateCheck(false);
      if (section === 'skills' && !skillsData.items.length && !skillsData.loading) loadSkills();
      if (section === 'memory' && !providersData.providers.length && !providersData.loading) loadProviders();
      if (section === 'ocr' && !ocrStatus.engines.length && !ocrStatus.loading) loadOcrStatus();
      if (section === 'advanced') loadContextPreview(draft);
    }, [section, snap.state]);

    const patch = (key, value) => {
      setSave({ state: 'idle', message: '', hints: null });
      setDraft((cur) => Object.assign({}, cur, { [key]: value }));
    };
    const patchNested = (group, key, value) => {
      setSave({ state: 'idle', message: '', hints: null });
      setDraft((cur) => Object.assign({}, cur, { [group]: Object.assign({}, (cur && cur[group]) || {}, { [key]: value }) }));
    };

    const isDirty = useMemo(() => {
      try { return JSON.stringify(draft) !== JSON.stringify(savedValues); } catch (e) { return false; }
    }, [draft, savedValues]);

    const commit = async () => {
      setSave({ state: 'saving', message: '', hints: null });
      try {
        const response = await fetch('/course-studio/api/settings', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        acceptDepth(data.values);
        setSavedValues(data.values || {});
        setDraft(data.values || {});
        if (data && data.values && data.values.appearanceConfig) setAppearanceConfig(data.values.appearanceConfig);
        if (data && data.values && data.values.sideChatConfig) setSideChatConfig(data.values.sideChatConfig);
        if (data.meta) setMeta(data.meta);
        setSave({ state: 'saved', message: '设置已保存。', hints: data.effectHints || null });
        if (section === 'skills') loadSkills();
        if (section === 'memory') loadProviders();
        if (section === 'advanced') loadContextPreview(data.values || {});
      } catch (error) {
        setSave({ state: 'error', message: '保存失败：' + String((error && error.message) || error), hints: null });
      }
    };

    const resetAll = async () => {
      if (typeof globalThis.confirm === 'function' && !globalThis.confirm('确认将学习模式全部设置恢复为默认值？')) return;
      setSave({ state: 'saving', message: '', hints: null });
      try {
        const response = await fetch('/course-studio/api/settings', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reset: true }),
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        acceptDepth(data.values);
        setSavedValues(data.values || {});
        setDraft(data.values || {});
        if (data && data.values && data.values.appearanceConfig) setAppearanceConfig(data.values.appearanceConfig);
        if (data && data.values && data.values.sideChatConfig) setSideChatConfig(data.values.sideChatConfig);
        setSave({ state: 'saved', message: '已恢复默认设置。', hints: data.effectHints || null });
      } catch (error) {
        setSave({ state: 'error', message: '恢复默认失败：' + String((error && error.message) || error), hints: null });
      }
    };

    const discardChanges = () => {
      setDraft(savedValues);
      setSave({ state: 'idle', message: '已取消未保存的修改。', hints: null });
    };

    const appearanceCfg = normalizeAppearance(draft && draft.appearanceConfig);
    const liveHostApp = useAppearance(appearanceCfg, props && props.hostTheme);

    if (snap.state === 'loading') return h('div', { className: 'csl-set' }, h('style', null, CSS_SETTINGS), h('p', { className: 'csl-set-muted' }, '正在读取设置…'));
    if (snap.state === 'error') return h('div', { className: 'csl-set' }, h('style', null, CSS_SETTINGS),
      h('p', { className: 'csl-set-error' }, '设置读取失败：' + snap.error),
      h('p', { className: 'csl-set-muted' }, '刷新当前页面可重试；如果刚安装，请先完全重启 DSH。'));

    const values = draft || {};
    const builtinPersonas = Array.isArray(meta.personas) && meta.personas.length ? meta.personas : FALLBACK_PERSONAS;
    const customPersonas = Array.isArray(values.customPersonas) ? values.customPersonas : [];
    const allPersonas = builtinPersonas.concat(customPersonas);
    const activePersona = allPersonas.find((p) => p.id === values.personaId) || allPersonas[0];
    const styleDims = Array.isArray(meta.styleDimensions) && meta.styleDimensions.length ? meta.styleDimensions : FALLBACK_STYLE_DIMS;
    const flowOrders = Array.isArray(meta.flowOrders) && meta.flowOrders.length ? meta.flowOrders : FALLBACK_FLOWS;
    const style = values.style || {};
    const strategy = values.strategy || {};
    const ocrCfg = values.ocrConfig || { strategy: values.ocr || 'auto', sparseThreshold: 60, engine: 'auto', device: 'auto', allowCloudOcr: false };
    const skillsCfg = values.skillsConfig || { enabledSkills: ['image-enhancement-tutor'], injectCatalog: true };
    const enabledSkills = Array.isArray(skillsCfg.enabledSkills) ? skillsCfg.enabledSkills : ['image-enhancement-tutor'];
    const learnedPrefs = Array.isArray(values.learnedPreferences) ? values.learnedPreferences : [];
    const memCfg = values.memoryConfig || {};
    const updateCfg = values.updateConfig || { notifyOnNewVersion: true, dismissedVersion: '' };
    const injections = values.injections || {};
    const currentVer = meta.version || getClientVersion();
    const updData = updateInfo.data || null;

    // 1. 导师个性化分区
    const renderPersonaSection = () => {
      const saveCustomPersona = () => {
        if (!editingPersona) return;
        const name = String(editingPersona.name || '').trim();
        const prompt = String(editingPersona.prompt || '').trim();
        if (!name || !prompt) return;
        const id = editingPersona.id || ('custom-' + Date.now().toString(36));
        const nextItem = {
          id,
          name: name.slice(0, 32),
          tagline: String(editingPersona.tagline || '').trim().slice(0, 60),
          description: String(editingPersona.description || '').trim().slice(0, 200),
          prompt: prompt.slice(0, 1200),
          custom: true,
        };
        const exists = customPersonas.some((p) => p.id === id);
        const nextList = exists ? customPersonas.map((p) => (p.id === id ? nextItem : p)) : customPersonas.concat([nextItem]);
        patch('customPersonas', nextList);
        patch('personaId', id);
        setEditingPersona(null);
      };
      const deleteCustomPersona = (id) => {
        const nextList = customPersonas.filter((p) => p.id !== id);
        patch('customPersonas', nextList);
        if (values.personaId === id) patch('personaId', 'default');
      };
      const addManualPref = () => {
        const rule = String(newPrefRule || '').trim();
        if (!rule) return;
        const item = {
          id: 'pref-' + Date.now().toString(36),
          scope: newPrefScope,
          courseId: '',
          courseName: newPrefScope === 'course' ? String(newPrefCourse || '当前课程').trim() : '',
          category: 'general',
          rule,
          source: 'settings',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        patch('learnedPreferences', learnedPrefs.concat([item]));
        setNewPrefRule('');
      };
      const removePref = (id) => patch('learnedPreferences', learnedPrefs.filter((p) => p.id !== id));

      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'persona' },
        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '基础人设与教学风格'),
              h('p', { className: 'csl-set-group-desc' }, '选择导师的整体性格基线，或创建你自己的专属自定义人设。')),
            h('button', {
              type: 'button', className: 'csl-btn csl-btn-sm',
              onClick: () => setEditingPersona({ id: '', name: '', tagline: '', description: '', prompt: '' }),
            }, '+ 新建自定义人设')),
          h('div', { className: 'csl-set-group-body' },
            h('div', { className: 'csl-persona-grid' }, allPersonas.map((p) =>
              h('button', {
                key: p.id, type: 'button',
                className: 'csl-persona-card' + (values.personaId === p.id ? ' is-active' : ''),
                onClick: () => patch('personaId', p.id),
              },
                h('span', { className: 'csl-persona-name' },
                  h('span', null, p.name),
                  p.custom ? h('span', { className: 'csl-badge csl-badge-accent' }, '自定义') : null),
                h('span', { className: 'csl-persona-tag' }, p.tagline || p.description || '')))),
            activePersona ? h('div', { className: 'csl-set-banner', style: { marginTop: '10px' } },
              h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
                h('strong', null, '当前人设：' + activePersona.name),
                activePersona.custom ? h('div', { style: { display: 'flex', gap: '6px' } },
                  h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => setEditingPersona(Object.assign({}, activePersona)) }, '编辑'),
                  h('button', { type: 'button', className: 'csl-btn csl-btn-sm csl-btn-danger', onClick: () => deleteCustomPersona(activePersona.id) }, '删除')) : null),
              h('p', { style: { margin: '4px 0 0', opacity: .82 } }, activePersona.description || activePersona.tagline || activePersona.prompt)) : null,
            editingPersona ? h('div', { className: 'csl-list-card', style: { marginTop: '10px' } },
              h('strong', null, editingPersona.id ? '编辑自定义人设' : '创建自定义人设'),
              h('input', { className: 'csl-set-input', placeholder: '人设名称（如：竞赛教练）', value: editingPersona.name, onChange: (e) => setEditingPersona(Object.assign({}, editingPersona, { name: e.target.value })) }),
              h('input', { className: 'csl-set-input', placeholder: '一句话教学特点（可选）', value: editingPersona.tagline, onChange: (e) => setEditingPersona(Object.assign({}, editingPersona, { tagline: e.target.value })) }),
              h('textarea', { className: 'csl-set-textarea', rows: 3, placeholder: '描述该人设的语气、讲解原则与互动方式…', value: editingPersona.prompt, onChange: (e) => setEditingPersona(Object.assign({}, editingPersona, { prompt: e.target.value })) }),
              h('div', { style: { display: 'flex', gap: '8px' } },
                h('button', { type: 'button', className: 'csl-btn csl-btn-primary csl-btn-sm', onClick: saveCustomPersona }, '应用人设'),
                h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => setEditingPersona(null) }, '取消'))) : null)),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '独立风格与语气微调'),
              h('p', { className: 'csl-set-group-desc' }, '仅非「默认」项会写入导师提示词，既精确生效又避免浪费上下文 Token。'))),
          h('div', { className: 'csl-set-group-body' }, styleDims.map((dim) =>
            h(SettingRow, {
              key: dim.key,
              label: dim.label,
              desc: dim.description,
              control: h('select', {
                className: 'csl-pill-select',
                'aria-label': dim.label,
                value: style[dim.key] || 'default',
                onChange: (e) => patchNested('style', dim.key, e.target.value),
              },
                h('option', { value: 'less' }, '减少'),
                h('option', { value: 'default' }, '默认'),
                h('option', { value: 'more' }, '增强')),
            })))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '聊天中记住的长期偏好（' + learnedPrefs.length + '）'),
              h('p', { className: 'csl-set-group-desc' }, '在聊天里说「记住，以后…」时会自动保存到这里；不依赖第三方长期记忆插件，也不会覆盖下方手写提示词。'))),
          h('div', { className: 'csl-set-group-body' },
            learnedPrefs.length ? h('div', { className: 'csl-card-list' }, learnedPrefs.map((pref) =>
              h('div', { key: pref.id, className: 'csl-list-card' },
                h('div', { className: 'csl-list-card-top' },
                  h('div', { className: 'csl-list-card-info' },
                    h('div', { className: 'csl-list-card-title' },
                      h('span', { className: 'csl-badge ' + (pref.scope === 'course' ? 'csl-badge-warn' : 'csl-badge-accent') }, pref.scope === 'course' ? ('课程：' + (pref.courseName || pref.courseId || '当前课程')) : '全局偏好'),
                      h('span', { className: 'csl-badge' }, pref.source === 'chat' ? '来自聊天' : '手动添加')),
                    h('p', { className: 'csl-list-card-desc', style: { color: 'var(--cs-fg)' } }, pref.rule)),
                  h('button', { type: 'button', className: 'csl-btn csl-btn-sm csl-btn-danger', onClick: () => removePref(pref.id) }, '删除'))))) :
              h('p', { className: 'csl-set-muted', style: { margin: '10px 0 6px', fontSize: '13px' } }, '暂无已保存的长期偏好。你可以在聊天中直接告诉导师，或在下方手动添加。'),
            h('div', { className: 'csl-toolbar' },
              h('select', { className: 'csl-pill-select', style: { minWidth: '100px' }, value: newPrefScope, onChange: (e) => setNewPrefScope(e.target.value) },
                h('option', { value: 'global' }, '全局偏好'),
                h('option', { value: 'course' }, '指定课程')),
              newPrefScope === 'course' ? h('input', { className: 'csl-set-input', style: { flex: '0 1 130px' }, placeholder: '课程名（如操作系统）', value: newPrefCourse, onChange: (e) => setNewPrefCourse(e.target.value) }) : null,
              h('input', { className: 'csl-set-input', placeholder: '输入一条长期偏好，例如：讲公式前先解释每个符号的含义', value: newPrefRule, onChange: (e) => setNewPrefRule(e.target.value) }),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: addManualPref }, '添加')))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '手写导师提示词补充'),
              h('p', { className: 'csl-set-group-desc' }, '独立保存你的自由文本补充指令，追加在导师提示词末尾，永不被自动偏好修改覆盖。'))),
          h('div', { className: 'csl-set-group-body' },
            h('div', { style: { paddingTop: '10px' } },
              h('textarea', {
                className: 'csl-set-textarea', rows: 5,
                value: values.coachAppend || '',
                placeholder: '例如：多用对比表；先给反例再给定义；公式后面跟一个手算例子。',
                onChange: (e) => patch('coachAppend', e.target.value),
              })))));
    };

    // 1.5 外观与主题分区（同步 DSH 外观 + 背景透明兼容美化插件）
    const renderAppearanceSection = () => {
      const modes = [
        { id: 'sync', icon: '◐', name: '同步 DSH 外观', sub: '跟随宿主浅/深色与主题插件（推荐）' },
        { id: 'light', icon: '☀', name: '浅色', sub: '始终使用浅色讲义配色' },
        { id: 'dark', icon: '☾', name: '深色', sub: '始终使用深色讲义配色' },
      ];
      const hostLabel = liveHostApp.hostTheme === 'light' ? '浅色' : '深色';
      const resolvedLabel = liveHostApp.resolvedTheme === 'light' ? '浅色' : '深色';
      const statusText = appearanceCfg.themeMode === 'sync'
        ? ('当前已同步 DSH 外观：' + hostLabel + '模式' + (liveHostApp.beautifyActive ? '（已检测到壁纸/美化插件接管）' : ''))
        : ('已手动固定为：' + resolvedLabel + '模式（当前 DSH 宿主为' + hostLabel + '模式）');

      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'appearance' },
        h('section', { className: 'csl-set-group', 'data-appearance-settings': 'true' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '外观主题'),
              h('p', { className: 'csl-set-group-desc' }, '自动与 DSH 设置里的「外观」（浅色 / 深色 / 跟随系统）及 DSH Wallpaper Engine 等美化插件保持同步。')),
            h('span', { className: 'csl-badge csl-badge-accent' }, '当前：' + resolvedLabel + (appearanceCfg.transparentBg ? ' · 透明' : ' · 纯色'))),
          h('div', { className: 'csl-set-group-body' },
            h('div', { className: 'csl-theme-grid', role: 'radiogroup', 'aria-label': '讲义外观主题' }, modes.map((m) =>
              h('button', {
                key: m.id,
                type: 'button',
                role: 'radio',
                'aria-checked': appearanceCfg.themeMode === m.id ? 'true' : 'false',
                'data-theme-option': m.id,
                className: 'csl-theme-card' + (appearanceCfg.themeMode === m.id ? ' is-active' : ''),
                onClick: () => patchNested('appearanceConfig', 'themeMode', m.id),
              },
                h('span', { className: 'csl-theme-icon', 'aria-hidden': true }, m.icon),
                h('span', { className: 'csl-theme-name' }, m.name),
                h('span', { className: 'csl-theme-sub' }, m.sub)))),
            h('div', { className: 'csl-set-banner', style: { marginTop: '6px', marginBottom: '4px' } }, statusText),
            h(SettingRow, {
              label: '讲义背景透明（兼容壁纸与美化插件）',
              desc: '默认开启：讲义外层背景透明，内部批改、图解、公式与进度卡片采用通透半透明层次，无缝融入 DSH 原生背景和 DSH Wallpaper Engine 等美化插件；关闭后恢复独立纯色背景。',
              control: h(ToggleSwitch, {
                label: '讲义背景透明（兼容壁纸与美化插件）',
                checked: appearanceCfg.transparentBg !== false,
                onChange: (v) => patchNested('appearanceConfig', 'transparentBg', v),
              }),
            }))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '效果预览'),
              h('p', { className: 'csl-set-group-desc' }, '保存设置后，当前会话中已展开的讲义卡会立即切换，无需重启或刷新。'))),
          h('div', { className: 'csl-set-group-body' },
            h('div', { className: 'csl-preview-stage' + (liveHostApp.resolvedTheme === 'light' ? ' is-light-bg' : '') },
              h('div', {
                className: 'csl-preview-card',
                'data-csl-theme': liveHostApp.resolvedTheme,
                'data-csl-surface': liveHostApp.surface,
              },
                h('div', { className: 'csl-preview-eyebrow' }, '— 第 1 章 · 讲义卡预览'),
                h('div', { className: 'csl-preview-title' }, '同步 DSH 外观与通透背景'),
                h('div', { style: { fontSize: '12.5px', opacity: .82 } }, appearanceCfg.transparentBg
                  ? '外层背景透明，背后壁纸与主题自然透出，正文与卡片保持清晰对比度。'
                  : '使用独立纯色纸面底色，与周围聊天区域清晰分隔。'),
                h('div', { className: 'csl-preview-inner' },
                  h('span', null, '批改得分 · 100% 补测正确率'),
                  h('strong', { style: { color: liveHostApp.resolvedTheme === 'light' ? '#15803d' : '#46cf95' } }, '2 / 2 题通过')))))));
    };

    // 2. 教学与讲义偏好分区
    const renderTeachingSection = () => h('div', { className: 'csl-set-main', 'data-settings-panel': 'teaching' },
      h('section', { className: 'csl-set-group' },
        h('div', { className: 'csl-set-group-head' },
          h('div', null,
            h('h3', { className: 'csl-set-group-title' }, '教学策略'),
            h('p', { className: 'csl-set-group-desc' }, '直接参与导师系统提示词组装，决定讲课顺序与演示偏好。'))),
        h('div', { className: 'csl-set-group-body' },
          h(SettingRow, {
            label: '知识点讲解顺序',
            desc: (flowOrders.find((f) => f.id === (strategy.flowOrder || 'auto')) || flowOrders[0]).description,
            control: h('select', {
              className: 'csl-pill-select',
              value: strategy.flowOrder || 'auto',
              onChange: (e) => patchNested('strategy', 'flowOrder', e.target.value),
            }, flowOrders.map((f) => h('option', { key: f.id, value: f.id }, f.label))),
          }),
          h(SettingRow, {
            label: '优先采用图形和交互演示',
            desc: '遇到调度、时间轴、流程、函数关系时优先生成可拖动交互图解。',
            control: h(ToggleSwitch, { label: '优先采用图形和交互演示', checked: strategy.preferInteractiveVisuals !== false, onChange: (v) => patchNested('strategy', 'preferInteractiveVisuals', v) }),
          }),
          h(SettingRow, {
            label: '优先采用数学公式和推导',
            desc: '加强定义符号化、公式代入与完整代数推导。',
            control: h(ToggleSwitch, { label: '优先采用数学公式和推导', checked: !!strategy.preferFormalMath, onChange: (v) => patchNested('strategy', 'preferFormalMath', v) }),
          }),
          h(SettingRow, {
            label: '自动根据掌握程度调整难度',
            desc: '结合你的错题与提问反馈动态调节讲解跨度与例题难度。',
            control: h(ToggleSwitch, { label: '自动根据掌握程度调整难度', checked: strategy.adaptiveDifficulty !== false, onChange: (v) => patchNested('strategy', 'adaptiveDifficulty', v) }),
          }),
          h(SettingRow, {
            label: '先思考、再展开例题模式',
            desc: '将例题背景、已知条件、表格与问题展示在折叠区外，分级提示和答案默认折叠。',
            control: h(ToggleSwitch, { label: '先思考再展开例题模式', checked: strategy.stepByStepThinkFirst !== false, onChange: (v) => patchNested('strategy', 'stepByStepThinkFirst', v) }),
          }))),

      h('section', { className: 'csl-set-group' },
        h('div', { className: 'csl-set-group-head' },
          h('div', null,
            h('h3', { className: 'csl-set-group-title' }, '讲义排版记号'),
            h('p', { className: 'csl-set-group-desc' }, '控制导师编写交互式讲义时的术语标记与副标题格式。'))),
        h('div', { className: 'csl-set-group-body' },
          h(SettingRow, {
            label: '讲义用红蓝标记关键术语',
            desc: '每小节用 <red>关键术语</red> 与 <blue>定义</blue> 标出 1–3 个核心词语，避免整句着色。',
            control: h(ToggleSwitch, { label: '讲义用红蓝标记关键术语', checked: !!values.highlightKeys, onChange: (v) => patch('highlightKeys', v) }),
          }),
          h(SettingRow, {
            label: '小节显示「追问句」副标题',
            desc: '主标题写概念全称，副标题写读者会追问的一句话，显示在标题下方。',
            control: h(ToggleSwitch, { label: '小节显示追问句副标题', checked: !!values.pointSubtitle, onChange: (v) => patch('pointSubtitle', v) }),
          }))),

      h('section', { className: 'csl-set-group', 'data-side-chat-settings': 'true' },
        h('div', { className: 'csl-set-group-head' },
          h('div', null,
            h('h3', { className: 'csl-set-group-title' }, '伴读（原生侧边对话）'),
            h('p', { className: 'csl-set-group-desc' }, '仅在学习模式下生效：自动在右侧边栏弹出 DSH 原生侧边对话，支持跟随导师或切换独立伴读人设（内置身份切割防 OOC）与按需图解。'))),
        h('div', { className: 'csl-set-group-body' },
          h(SettingRow, {
            label: '进入学习模式自动弹出伴读',
            desc: '在学习模式打开或完成首轮讲解后，自动在右侧边栏打开「伴读」；非学习模式绝不显示。',
            control: h(ToggleSwitch, {
              label: '进入学习模式自动弹出伴读',
              checked: (values.sideChatConfig || SIDE_CHAT_DEFAULTS).enabled !== false,
              onChange: (v) => patchNested('sideChatConfig', 'enabled', v),
            }),
          }),
          h(SettingRow, {
            label: '伴读思考深度（节省 Token）',
            desc: '自动轻量随自动思考开关启用，关闭后使用手动档位。固定低档或中档独立生效，实际档位取决于模型支持。',
            control: h('select', {
              className: 'csl-pill-select',
              value: (values.sideChatConfig || SIDE_CHAT_DEFAULTS).reasoningMode || 'auto',
              onChange: (e) => patchNested('sideChatConfig', 'reasoningMode', e.target.value),
            },
              h('option', { value: 'auto' }, '自动（轻量优先）'),
              h('option', { value: 'low' }, '始终低档（最省 Token）'),
              h('option', { value: 'medium' }, '中档'),
              h('option', { value: 'follow' }, '使用宿主档位')),
          }),
          (() => {
            const sideCfg = Object.assign({}, SIDE_CHAT_DEFAULTS, values.sideChatConfig || {});
            const activeCompanionId = sideCfg.personaId || 'follow';
            const companionList = (Array.isArray(meta.companionPersonas) && meta.companionPersonas.length)
              ? meta.companionPersonas
              : COMPANION_PERSONAS;
            const activePreset = companionList.find((p) => p.id === activeCompanionId);
            return h('div', { className: 'csl-set-subblock', 'data-companion-persona-picker': 'true', style: { paddingTop: '10px', borderTop: '1px solid var(--cs-border-soft, rgba(255,255,255,0.08))' } },
              h('div', { className: 'csl-set-row-label', style: { fontWeight: 600, fontSize: '13px', marginBottom: '2px' } }, '伴读独立人设（内置防 OOC 身份切割）'),
              h('div', { className: 'csl-set-row-desc', style: { fontSize: '12px', opacity: 0.78, marginBottom: '8px' } },
                '默认跟随主对话导师；切为独立人设后，伴读会自动区分「主讲导师的讲义」与「自己的伴读角色」，改完设置下一轮追问立即生效。'),
              h('div', { className: 'csl-persona-grid' },
                companionList.map((p) => h('button', {
                  key: p.id,
                  type: 'button',
                  className: 'csl-persona-card' + (activeCompanionId === p.id ? ' is-active' : ''),
                  'data-companion-persona': p.id,
                  onClick: () => patchNested('sideChatConfig', 'personaId', p.id),
                },
                  h('span', { className: 'csl-persona-name' }, p.name),
                  h('span', { className: 'csl-persona-tag' }, p.tagline))),
                h('button', {
                  key: 'custom',
                  type: 'button',
                  className: 'csl-persona-card' + (activeCompanionId === 'custom' ? ' is-active' : ''),
                  'data-companion-persona': 'custom',
                  onClick: () => patchNested('sideChatConfig', 'personaId', 'custom'),
                },
                  h('span', { className: 'csl-persona-name' }, '自定义伴读'),
                  h('span', { className: 'csl-persona-tag' }, '自由设定独立伴读性格、口癖与欢迎语'))),
              activePreset && activePreset.id !== 'follow'
                ? h('div', {
                    className: 'csl-set-note',
                    'data-companion-persona-preview': activePreset.id,
                    style: { marginTop: '8px', padding: '9px 11px', borderRadius: '8px', fontSize: '12px', lineHeight: 1.55, background: 'color-mix(in srgb, var(--cs-accent) 7%, transparent)', border: '1px solid color-mix(in srgb, var(--cs-accent) 22%, transparent)' },
                  },
                    h('div', null, activePreset.description),
                    h('div', { style: { marginTop: '4px', opacity: 0.85 } }, '首条欢迎语：「' + activePreset.greeting + '」'))
                : null,
              activeCompanionId === 'custom'
                ? h('div', {
                    'data-companion-persona-custom': 'true',
                    style: { marginTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' },
                  },
                    !sideCfg.customPersonaPrompt?.trim() && h('small', null, '填写人设后启用自定义欢迎语。留空时跟随主导师。'),
                    h('input', {
                      type: 'text',
                      className: 'csl-set-input',
                      maxLength: 32,
                      placeholder: '伴读称呼（可选，例如：温柔学姐 / 毒舌同桌 / 架构师助教）',
                      value: sideCfg.customPersonaName || '',
                      onChange: (e) => patchNested('sideChatConfig', 'customPersonaName', e.target.value),
                    }),
                    h('textarea', {
                      className: 'csl-set-textarea',
                      rows: 3,
                      maxLength: 1200,
                      placeholder: '写清楚伴读的性格、口吻与讲解偏好，建议附 1~2 句口癖示例（最能防 OOC）。留空时自动回退为跟随主对话导师。',
                      value: sideCfg.customPersonaPrompt || '',
                      onChange: (e) => patchNested('sideChatConfig', 'customPersonaPrompt', e.target.value),
                    }),
                    h('input', {
                      type: 'text',
                      className: 'csl-set-input',
                      maxLength: 160,
                      placeholder: '自定义首次打开欢迎语（可选，留空用默认欢迎语）',
                      value: sideCfg.customGreeting || '',
                      onChange: (e) => patchNested('sideChatConfig', 'customGreeting', e.target.value),
                    }))
                : null);
          })())));

    // 3. 技能管理分区
    const renderSkillsSection = () => {
      const enabledSet = new Set(enabledSkills);
      const q = skillQuery.trim().toLowerCase();
      const visibleSkills = (skillsData.items || []).filter((sk) => {
        if (skillFilter === 'enabled' && !enabledSet.has(sk.id)) return false;
        if (skillFilter === 'builtin' && !sk.builtin) return false;
        if (skillFilter === 'local' && sk.builtin) return false;
        if (q && !String(sk.name || '').toLowerCase().includes(q) && !String(sk.description || '').toLowerCase().includes(q) && !String(sk.id || '').toLowerCase().includes(q)) return false;
        return true;
      });
      const toggleSkill = (id, on) => {
        const next = new Set(enabledSkills);
        if (on) next.add(id); else next.delete(id);
        patchNested('skillsConfig', 'enabledSkills', Array.from(next));
      };
      const batchSet = (on) => {
        const next = new Set(enabledSkills);
        for (const sk of visibleSkills) {
          if (on) next.add(sk.id); else next.delete(sk.id);
        }
        patchNested('skillsConfig', 'enabledSkills', Array.from(next));
      };

      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'skills' },
        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '技能加载与目录注入'),
              h('p', { className: 'csl-set-group-desc' }, '技能加载决定导师可使用哪些技能；目录注入决定是否自动把已启用技能的名称和简介写进上下文。关闭某个技能后，其内容与简介都不会再进入学习模式。'))),
          h('div', { className: 'csl-set-group-body' },
            h(SettingRow, {
              label: '主动向导师注入已启用技能目录（skill-catalog）',
              desc: '开启后导师每轮能看到已启用技能的简介摘要；关闭后仍可在对话中直接点名调用已启用技能，节省上下文。',
              control: h(ToggleSwitch, {
                label: '主动注入已启用技能目录',
                checked: skillsCfg.injectCatalog !== false && injections['skill-catalog'] !== false,
                onChange: (v) => {
                  patchNested('skillsConfig', 'injectCatalog', v);
                  patchNested('injections', 'skill-catalog', v);
                },
              }),
            }))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '精确技能列表（已启用 ' + enabledSkills.length + ' / 共 ' + (skillsData.items || []).length + '）'),
              h('p', { className: 'csl-set-group-desc' }, '自动发现插件内置、~/.dsh/skills 与 ~/.agents/skills 中的可用技能。默认仅启用学习模式内置技能，保持轻量化。')),
            h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: loadSkills }, skillsData.loading ? '刷新中…' : '刷新列表')),
          h('div', { className: 'csl-set-group-body' },
            h('div', { className: 'csl-toolbar' },
              h('input', { className: 'csl-set-input', placeholder: '搜索技能名称或简介…', value: skillQuery, onChange: (e) => setSkillQuery(e.target.value) }),
              h('select', { className: 'csl-pill-select', value: skillFilter, onChange: (e) => setSkillFilter(e.target.value) },
                h('option', { value: 'all' }, '全部来源'),
                h('option', { value: 'enabled' }, '仅看已启用'),
                h('option', { value: 'builtin' }, '插件内置'),
                h('option', { value: 'local' }, '本机技能')),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => batchSet(true) }, '批量启用'),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => batchSet(false) }, '批量禁用')),
            skillsData.error ? h('p', { className: 'csl-set-error' }, '技能扫描失败：' + skillsData.error) : null,
            visibleSkills.length ? h('div', { className: 'csl-card-list' }, visibleSkills.map((sk) => {
              const on = enabledSet.has(sk.id);
              const open = expandedSkill === sk.id;
              return h('div', { key: sk.id, className: 'csl-list-card' },
                h('div', { className: 'csl-list-card-top' },
                  h('div', { className: 'csl-list-card-info' },
                    h('div', { className: 'csl-list-card-title' },
                      h('span', null, sk.name),
                      sk.builtin ? h('span', { className: 'csl-badge csl-badge-accent' }, '内置技能') : h('span', { className: 'csl-badge' }, sk.sourceLabel),
                      h('span', { className: 'csl-badge ' + (on ? 'csl-badge-ok' : '') }, on ? '已启用' : '未启用')),
                    h('p', { className: 'csl-list-card-desc' }, sk.description || '（无简介）')),
                  h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
                    h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => setExpandedSkill(open ? '' : sk.id) }, open ? '收起' : '详情'),
                    h(ToggleSwitch, { label: '启用技能 ' + sk.name, checked: on, onChange: (v) => toggleSkill(sk.id, v) }))),
                open ? h('div', null,
                  h('div', { className: 'csl-list-card-meta' }, h('span', null, '路径：' + sk.skillFile)),
                  h('pre', { className: 'csl-detail-pre' }, sk.preview || '（空）')) : null);
            })) : h('p', { className: 'csl-set-muted', style: { padding: '10px 0' } }, skillsData.loading ? '正在扫描本机可用技能…' : '当前筛选条件下没有技能。'))));
    };

    // 4. 记忆与上下文管理分区
    const study = values.study || {};
    const studySwitch = (key,label,desc) => h(SettingRow,{label,desc,
      control:h(ToggleSwitch,{label,checked:study[key] !== false,onChange:v=>patchNested('study',key,v)})});
    const studySelect = (key,label,choices,desc) => h(SettingRow,{key,label,desc,
      control:h('select',{className:'csl-pill-select','aria-label':label,value:study[key],
        onChange:e=>patchNested('study',key,e.target.value)},
        Object.entries(choices).map(([id,name])=>h('option',{key:id,value:id},name)))});
    const studyNumber = (key,label,min,max) => h(SettingRow,{label,
      desc:min+'–'+max+' K，保存时自动校正范围。',
      control:h('input',{type:'number',min,max,step:1,className:'csl-set-input csl-num-ctrl',
        'aria-label':label,value:study[key] ?? '',onChange:e=>patchNested('study',key,e.target.value===''?null:Number(e.target.value))})});
    const renderStudy = () => h('section',{className:'csl-set-group','data-study-policy':'true'},
      h('div',{className:'csl-set-group-head'},h('div',null,
        h('h3',{className:'csl-set-group-title'},'上下文压缩与章节归档'),
        h('p',{className:'csl-set-group-desc'},'保存后下一轮生效。压缩保留近期完整对话，遇到未完成测验可延后。小窗口会自动缩减预算。'))),
      h('div',{className:'csl-set-group-body'},
        studySelect('mode','压缩策略',{economy:'省钱 · 32K',balanced:'均衡 · 64K',fidelity:'高保真 · 128K',host:'跟随宿主',custom:'自定义'},
          ({economy:'近期原文 8K，摘要目标 2K。',balanced:'近期原文 16K，摘要目标 4K。',fidelity:'近期原文 32K，摘要目标 8K。',
            host:'关闭学习模式提前压缩，使用 DSH 默认策略。',custom:'1 K = 1024 Token。摘要目标为软限制。'})[study.mode]),
        study.mode==='custom' && h('div',null,
          studyNumber('threshold','触发阈值（K）',8,2048),
          studyNumber('retain','近期原文（K）',2,Math.max(4,(study.threshold||64)-4)),
          studyNumber('summaryK','摘要目标（K）',1,Math.max(1,Math.min(32,(study.threshold||64)-(study.retain||16)-2)))),
        study.mode!=='host' && studySwitch('cards','历史讲义卡精简','提前压缩时保留要点与原卡编号，原始聊天卡片不改动。'),
        studySwitch('archive','章节归档','确认进入下一章时，在课程记录中保存已通过章节的复习索引。'),
        h('button',{type:'button',className:'csl-btn',onClick:()=>patch('study',{
          ...study,mode:'balanced',threshold:64,retain:16,summaryK:4,cards:true,archive:true,
        })},'恢复压缩与归档默认值')));

    const renderDepthSection = () => h('div',{className:'csl-set-main','data-settings-panel':'depth'},
      h('section',{className:'csl-set-group'},
        h('div',{className:'csl-set-group-head'},h('div',null,
          h('h3',{className:'csl-set-group-title'},'自动思考深度'),
          h('p',{className:'csl-set-group-desc'},'适用于所有学习会话。也可以在对话框的模型菜单中直接切换。'))),
        h('div',{className:'csl-set-group-body'},
          studySwitch('dynamic','按学习任务自动调整',study.dynamic!==false
            ? '推理等级锁定为「自动」。关闭并保存后，可在模型菜单手动选择。'
            : '使用模型菜单中手动选择的推理等级。已设定的任务档位会保留。'))),
      study.dynamic!==false && h('section',{className:'csl-set-group'},
        h('div',{className:'csl-set-group-head'},h('div',null,
          h('h3',{className:'csl-set-group-title'},'各类任务的思考深度'),
          h('p',{className:'csl-set-group-desc'},'未识别任务或模型不支持所选档位时，沿用当前模型设置。'))),
        h('div',{className:'csl-set-group-body'},
          Object.entries({simple:'简单确认与继续学习',lesson:'普通知识点讲解',summary:'讲义整理与总结',quiz:'常规出题',
            challenge:'复杂出题',proof:'数学推导与计算',code:'算法与代码分析',grading:'判分与错因诊断',synthesis:'跨章节综合分析'})
            .map(([key,label])=>studySelect(key,label,{follow:'跟随当前模型',low:'低 · Low',medium:'中 · Medium',high:'高 · High'})),
          h('button',{type:'button',className:'csl-btn',onClick:()=>patch('study',{
            ...study,simple:'low',lesson:'medium',summary:'medium',quiz:'medium',challenge:'high',proof:'high',code:'high',grading:'high',synthesis:'high',
          })},'恢复任务默认档位'))));

    const renderMemorySection = () => {
      const builtinMods = providersData.builtinModules && providersData.builtinModules.length ? providersData.builtinModules : [
        { id: 'courseProgress', name: '课程进度记录', source: '学习模式内置', description: '记录章节进度与交卷时间线。' },
        { id: 'mistakeBook', name: '错题本与错因诊断', source: '学习模式内置', description: '保存错题、错因分析与复习记录。' },
        { id: 'knowledgeMastery', name: '知识点掌握度', source: '学习模式内置', description: '按章节与知识点统计掌握状态。' },
        { id: 'teachingPreferences', name: '学员教学偏好', source: '学习模式内置', description: '保存聊天中记住的长期教学偏好。' },
      ];
      const externalProviders = (providersData.providers || []).filter((p) => p.id !== 'skill-catalog');

      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'memory' },
        renderStudy(),
        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '学习模式自身记忆（独立运行，不受第三方插件开关影响）'),
              h('p', { className: 'csl-set-group-desc' }, '即使完全关闭第三方长期记忆插件，学习模式自身的课程进度、错题本、掌握度与教学偏好仍完整可用。'))),
          h('div', { className: 'csl-set-group-body' }, builtinMods.map((mod) =>
            h(SettingRow, {
              key: mod.id,
              label: mod.name,
              desc: mod.description + '（来源：' + mod.source + '）',
              control: h(ToggleSwitch, {
                label: mod.name,
                checked: memCfg[mod.id] !== false,
                onChange: (v) => patchNested('memoryConfig', mod.id, v),
              }),
            })))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '第三方记忆插件与宿主动态上下文'),
              h('p', { className: 'csl-set-group-desc' }, '按真实检测到的宿主插件分别控制，默认禁止无关的其它会话记忆干扰学习。')),
            h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: loadProviders }, providersData.loading ? '检测中…' : '重新检测')),
          h('div', { className: 'csl-set-group-body' },
            h(SettingRow, {
              label: '禁止其它会话记忆干扰学习',
              desc: '默认开启：阻止非本课程的闲聊和跨会话记忆自动注入学习上下文。',
              control: h(ToggleSwitch, {
                label: '禁止其它会话记忆干扰学习',
                checked: !memCfg.otherSessionMemory,
                onChange: (v) => patchNested('memoryConfig', 'otherSessionMemory', !v),
              }),
            }),
            providersData.error ? h('p', { className: 'csl-set-error' }, '宿主上下文检测失败：' + providersData.error) : null,
            externalProviders.length ? h('div', { className: 'csl-card-list', style: { marginTop: '8px' } }, externalProviders.map((prov) => {
              const checked = typeof injections[prov.id] === 'boolean' ? injections[prov.id] : prov.enabled;
              const badgeCls = !prov.installed ? '' : checked ? 'csl-badge-ok' : 'csl-badge-warn';
              const badgeText = !prov.installed ? '未安装' : checked ? '允许注入' : '已在学习模式隔离';
              return h('div', { key: prov.id, className: 'csl-list-card' },
                h('div', { className: 'csl-list-card-top' },
                  h('div', { className: 'csl-list-card-info' },
                    h('div', { className: 'csl-list-card-title' },
                      h('span', null, prov.name),
                      h('span', { className: 'csl-badge' }, prov.source),
                      h('span', { className: 'csl-badge ' + badgeCls }, badgeText)),
                    h('p', { className: 'csl-list-card-desc' }, prov.description)),
                  h(ToggleSwitch, {
                    label: prov.name,
                    checked: prov.installed && checked,
                    disabled: !prov.installed,
                    onChange: (v) => {
                      patchNested('injections', prov.id, v);
                      if (prov.id === 'memos-local-memory') patchNested('memoryConfig', 'thirdPartyMemory', v);
                    },
                  })));
            })) : h('p', { className: 'csl-set-muted', style: { padding: '8px 0' } }, providersData.loading ? '正在检测宿主已注册的插件与上下文提供者…' : '未检测到额外的第三方上下文注入插件。'))));
    };

    // 5. OCR 识别配置分区
    const renderOcrSection = () => {
      const runTest = async () => {
        setOcrTest({ running: true, result: null });
        try {
          const r = await fetch('/course-studio/api/ocr/test', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ engine: ocrCfg.engine || 'auto', device: ocrCfg.device || 'auto' }),
          });
          const data = await r.json();
          setOcrTest({ running: false, result: data });
        } catch (err) {
          setOcrTest({ running: false, result: { ok: false, error: String((err && err.message) || err) } });
        }
      };
      const runInstall = async () => {
        setOcrInstall({ running: true, result: null });
        try {
          const r = await fetch('/course-studio/api/ocr/install', { method: 'POST', credentials: 'same-origin' });
          const data = await r.json();
          setOcrInstall({ running: false, result: data });
          if (data.status) setOcrStatus({ loading: false, gpu: data.status.gpu || null, engines: data.status.engines || [], recommendedEngine: data.status.recommendedEngine || null, error: '' });
          else loadOcrStatus();
        } catch (err) {
          setOcrInstall({ running: false, result: { ok: false, error: String((err && err.message) || err) } });
        }
      };
      const engines = ocrStatus.engines || [];

      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'ocr' },
        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, 'OCR 触发策略与引擎选择'),
              h('p', { className: 'csl-set-group-desc' }, '触发策略与底层引擎独立配置。自动模式支持失败回退并提示实际引擎；显式指定某个引擎时绝不静默切换。'))),
          h('div', { className: 'csl-set-group-body' },
            h(SettingRow, {
              label: '触发策略',
              desc: '决定导入 PPTX 课件时对哪些页面执行本地 OCR 补识别。',
              control: h('select', {
                className: 'csl-pill-select',
                value: ocrCfg.strategy || values.ocr || 'auto',
                onChange: (e) => { patchNested('ocrConfig', 'strategy', e.target.value); patch('ocr', e.target.value); },
              },
                h('option', { value: 'auto' }, '自动识别少字页'),
                h('option', { value: 'all' }, '全部页面识别'),
                h('option', { value: 'off' }, '关闭 OCR')),
            }),
            h(SettingRow, {
              label: '少字页判定阈值（字符数）',
              desc: '当某页 PPT 提取的原生文字少于该阈值且含嵌入图片时触发自动 OCR（默认 60）。',
              control: h('input', {
                type: 'number', min: 10, max: 500, step: 10,
                className: 'csl-set-input csl-num-ctrl',
                value: ocrCfg.sparseThreshold ?? 60,
                onChange: (e) => patchNested('ocrConfig', 'sparseThreshold', Number(e.target.value)),
              }),
            }),
            h(SettingRow, {
              label: 'OCR 引擎选择',
              desc: '仅真正安装并验证可运行的引擎可用；显式指定不可用引擎时会明确报错而不静默替换。',
              control: h('select', {
                className: 'csl-pill-select',
                value: ocrCfg.engine || 'auto',
                onChange: (e) => patchNested('ocrConfig', 'engine', e.target.value),
              },
                h('option', { value: 'auto' }, '自动选择（优先可用/GPU）'),
                h('option', { value: 'rapidocr' }, 'RapidOCR (ONNX)'),
                h('option', { value: 'windows' }, 'Windows 系统 OCR'),
                h('option', { value: 'paddleocr' }, 'PaddleOCR（需本机安装）')),
            }),
            h(SettingRow, {
              label: '执行设备偏好',
              desc: '支持 GPU 加速的引擎在自动/GPU 模式下优先使用本机显卡并验证实际运行设备。',
              control: h('select', {
                className: 'csl-pill-select',
                value: ocrCfg.device || 'auto',
                onChange: (e) => patchNested('ocrConfig', 'device', e.target.value),
              },
                h('option', { value: 'auto' }, '自动（GPU 优先）'),
                h('option', { value: 'gpu' }, '优先 GPU'),
                h('option', { value: 'cpu' }, '仅使用 CPU')),
            }),
            h(SettingRow, {
              label: '严格本地识别（隐私保护）',
              desc: '默认强制仅在本机执行 OCR，未经同意绝不将课件或手写答案上传至任何第三方 OCR 服务。',
              control: h('span', { className: 'csl-badge csl-badge-ok' }, '纯本地离线'),
            }))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '本机环境与引擎状态'),
              h('p', { className: 'csl-set-group-desc' }, ocrStatus.gpu && ocrStatus.gpu.available
                ? ('检测到显卡：' + ocrStatus.gpu.name + '（显存 ' + ocrStatus.gpu.memory + '，驱动 ' + ocrStatus.gpu.driver + '）')
                : '未检测到 NVIDIA 独立显卡或尚未探测')),
            h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: loadOcrStatus }, ocrStatus.loading ? '检测中…' : '检测环境'),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', disabled: ocrTest.running, onClick: runTest }, ocrTest.running ? '测试中…' : '测试识别'),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', disabled: ocrInstall.running, onClick: runInstall }, ocrInstall.running ? '安装中…' : '安装 RapidOCR'))),
          h('div', { className: 'csl-set-group-body' },
            ocrTest.result ? h('div', { className: 'csl-set-banner ' + (ocrTest.result.ok ? 'is-ok' : 'is-err') },
              ocrTest.result.ok
                ? ('测试通过 · 引擎：' + (ocrTest.result.engineName || ocrTest.result.engine) + ' · 设备：' + (ocrTest.result.device || '—') + ' · 耗时 ' + ocrTest.result.elapsedMs + ' ms · 识别：' + (ocrTest.result.lines || []).join(' / '))
                : ('测试未通过：' + (ocrTest.result.error || '未知错误'))) : null,
            ocrInstall.result ? h('div', { className: 'csl-set-banner ' + (ocrInstall.result.ok ? 'is-ok' : 'is-err') },
              ocrInstall.result.ok ? 'RapidOCR 托管环境安装并自检完成。' : ('安装未完成：' + (ocrInstall.result.error || '请查看日志')),
              ocrInstall.result.log ? h('pre', { className: 'csl-detail-pre' }, ocrInstall.result.log) : null) : null,
            engines.length ? h('div', { className: 'csl-card-list', style: { marginTop: '8px' } }, engines.map((eng) =>
              h('div', { key: eng.id, className: 'csl-list-card' },
                h('div', { className: 'csl-list-card-top' },
                  h('div', { className: 'csl-list-card-info' },
                    h('div', { className: 'csl-list-card-title' },
                      h('span', null, eng.name),
                      h('span', { className: 'csl-badge ' + (eng.available ? 'csl-badge-ok' : 'csl-badge-err') }, eng.available ? '可用' : '不可用'),
                      h('span', { className: 'csl-badge' }, eng.installed ? '已安装' : '未安装'),
                      h('span', { className: 'csl-badge' }, eng.device || '—')),
                    h('div', { className: 'csl-list-card-meta', style: { marginTop: '4px' } },
                      h('span', null, '模型：' + (eng.model || '—')),
                      h('span', null, '版本：' + (eng.version || '—')),
                      h('span', null, '语言：' + ((eng.languages && eng.languages.join(', ')) || '—'))),
                    h('div', { className: 'csl-list-card-meta' }, h('span', null, '位置：' + (eng.modelDir || '—'))),
                    eng.unavailableReason ? h('p', { className: 'csl-list-card-desc', style: { color: 'var(--cs-err)' } }, '不可用原因：' + eng.unavailableReason) :
                      eng.notes ? h('p', { className: 'csl-list-card-desc' }, eng.notes) : null))))) :
              h('p', { className: 'csl-set-muted', style: { padding: '8px 0' } }, ocrStatus.loading ? '正在探测本机 GPU 与 OCR 引擎…' : '点击「检测环境」查看详细引擎状态。'))));
    };

    // 6. 知识库与检索分区
    const renderRetrievalSection = () => h('div', { className: 'csl-set-main', 'data-settings-panel': 'retrieval' },
      h('section', { className: 'csl-set-group' },
        h('div', { className: 'csl-set-group-head' },
          h('div', null,
            h('h3', { className: 'csl-set-group-title' }, '知识库与课件检索默认值'),
            h('p', { className: 'csl-set-group-desc' }, '配置 course_tutor 检索课件原文片段时的默认条数、Token 软预算与证据过滤策略。'))),
        h('div', { className: 'csl-set-group-body' },
          h(SettingRow, {
            label: '默认检索条数',
            desc: '单次 search 默认返回的最相关课件片段数（1–6）。',
            control: h('input', {
              type: 'number', min: 1, max: 6,
              className: 'csl-set-input csl-num-ctrl',
              value: values.searchLimit ?? 3,
              onChange: (e) => patch('searchLimit', Number(e.target.value)),
            }),
          }),
          h(SettingRow, {
            label: '片段估算上限（Token）',
            desc: '0 表示按查询长度自动调节（短词 370、长提问 900）；非零值范围 128–4096。',
            control: h('input', {
              type: 'number', min: 0, max: 4096, step: 32,
              className: 'csl-set-input csl-num-ctrl',
              value: values.budget ?? 0,
              onChange: (e) => patch('budget', Number(e.target.value)),
            }),
          }),
          h(SettingRow, {
            label: '默认严格过滤弱证据',
            desc: '开启后过滤匹配度较低的候选片段（含仅靠 OCR 弱命中的条目），减少无关上下文干扰。',
            control: h(ToggleSwitch, { label: '默认严格过滤弱证据', checked: !!values.strict, onChange: (v) => patch('strict', v) }),
          }))));

    // 7. 高级设置分区（版本检测与提醒 + 上下文注入预览 + Token 预估）
    const renderAdvancedSection = () => {
      const total = contextPreview.totalTokens || 0;
      const hasNew = Boolean(updData && updData.hasUpdate && updData.latestVersion);
      return h('div', { className: 'csl-set-main', 'data-settings-panel': 'advanced' },
        h('section', { className: 'csl-set-group', 'data-update-settings': 'true' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '版本检测与新版本提醒'),
              h('p', { className: 'csl-set-group-desc' }, '自动检测 GitHub 仓库是否有新版本发布，并在发现更新时温和提醒。')),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' } },
              hasNew
                ? h('span', { className: 'csl-badge csl-badge-warn' }, '发现新版本 v' + updData.latestVersion)
                : (updData && updData.ok && !updData.skipped ? h('span', { className: 'csl-badge csl-badge-ok' }, '已是最新 v' + currentVer) : h('span', { className: 'csl-badge' }, '当前 v' + currentVer)),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', disabled: updateInfo.loading, onClick: () => loadUpdateCheck(true) }, updateInfo.loading ? '检测中…' : '立即检查更新'))),
          h('div', { className: 'csl-set-group-body' },
            h(SettingRow, {
              label: '自动检测新版本并提醒',
              desc: '默认开启：在进入学习模式或设置页时静默检查 GitHub 是否有新版本，离线时不影响正常使用。',
              control: h(ToggleSwitch, {
                label: '自动检测新版本并提醒',
                checked: updateCfg.notifyOnNewVersion !== false,
                onChange: (v) => patchNested('updateConfig', 'notifyOnNewVersion', v),
              }),
            }),
            h(SettingRow, {
              label: '当前插件版本与发布源',
              desc: hasNew
                ? ('检测到最新版本 v' + updData.latestVersion + '，可前往仓库拉取更新后运行 npm ci && npm run build 并重启 DSH。')
                : (updateInfo.error ? ('检测异常：' + updateInfo.error) : (updData && updData.checkedAt ? ('最近检测：' + updData.checkedAt.replace('T', ' ').slice(0, 19)) : '点击右上角按钮立即检查 GitHub 最新版本。')),
              control: h('a', {
                className: 'csl-btn csl-btn-sm',
                href: (updData && updData.releaseUrl) || meta.repoUrl || 'https://github.com/Ritual06/dsh-course-studio',
                target: '_blank',
                rel: 'noopener noreferrer',
                style: { textDecoration: 'none' },
              }, hasNew ? '前往下载 v' + updData.latestVersion + ' ↗' : 'GitHub 仓库 ↗'),
            }))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '上下文注入预览与预估 Token 消耗'),
              h('p', { className: 'csl-set-group-desc' }, '实时估算当前草稿配置下，每轮对话进入导师上下文的各部分大小。')),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } },
              h('span', { className: 'csl-badge csl-badge-accent' }, '合计约 ' + total + ' tokens'),
              h('button', { type: 'button', className: 'csl-btn csl-btn-sm', onClick: () => loadContextPreview(draft) }, contextPreview.loading ? '计算中…' : '刷新预览'))),
          h('div', { className: 'csl-set-group-body' },
            contextPreview.error ? h('p', { className: 'csl-set-error' }, contextPreview.error) : null,
            (contextPreview.items || []).length ? h('div', { className: 'csl-card-list' }, contextPreview.items.map((item) => {
              const pct = total > 0 ? Math.min(100, Math.round((item.tokens / total) * 100)) : 0;
              return h('div', { key: item.id, className: 'csl-list-card' },
                h('div', { className: 'csl-list-card-top' },
                  h('div', { className: 'csl-list-card-info' },
                    h('div', { className: 'csl-list-card-title' },
                      h('span', null, item.label),
                      h('span', { className: 'csl-badge ' + (item.enabled ? 'csl-badge-ok' : '') }, item.enabled ? ('约 ' + item.tokens + ' tokens') : '未注入')),
                    h('div', { className: 'csl-token-bar-wrap' }, h('div', { className: 'csl-token-bar-fill', style: { width: pct + '%' } })),
                    item.preview ? h('pre', { className: 'csl-detail-pre' }, item.preview) : null)));
            })) : h('p', { className: 'csl-set-muted', style: { padding: '8px 0' } }, '正在计算上下文注入预览…'))),

        h('section', { className: 'csl-set-group' },
          h('div', { className: 'csl-set-group-head' },
            h('div', null,
              h('h3', { className: 'csl-set-group-title' }, '配置文件与诊断信息'),
              h('p', { className: 'csl-set-group-desc' }, '旧版配置已自动迁移，保存局部设置不会丢失其它选项。'))),
          h('div', { className: 'csl-set-group-body' },
            h(SettingRow, {
              label: '设置文件路径',
              desc: meta.settingsFile || '~/.dsh-course-studio/settings.json',
              control: h('span', { className: 'csl-badge' }, 'Schema v' + (values.version || 2)),
            }),
            h(SettingRow, {
              label: '恢复所有学习模式设置',
              desc: '将人设、风格、技能开关、记忆隔离、OCR 与检索参数全部重置为默认配置（不影响已导入课件和错题记录）。',
              control: h('button', { type: 'button', className: 'csl-btn csl-btn-danger csl-btn-sm', onClick: resetAll }, '恢复默认设置'),
            }))));
    };

    const panelContent = section === 'persona' ? renderPersonaSection()
      : section === 'appearance' ? renderAppearanceSection()
      : section === 'teaching' ? renderTeachingSection()
      : section === 'skills' ? renderSkillsSection()
      : section === 'depth' ? renderDepthSection()
      : section === 'memory' ? renderMemorySection()
      : section === 'ocr' ? renderOcrSection()
      : section === 'retrieval' ? renderRetrievalSection()
      : renderAdvancedSection();

    const hints = save.hints;
    const hintParts = [];
    if (hints) {
      if (hints.immediate && hints.immediate.length) hintParts.push('立即生效：' + hints.immediate.join('、'));
      if (hints.nextTurn && hints.nextTurn.length) hintParts.push('下一轮对话生效：' + hints.nextTurn.join('、'));
      if (hints.newSession && hints.newSession.length) hintParts.push('新建会话生效：' + hints.newSession.join('、'));
    }

    return h('div', { className: 'csl-set', 'data-settings-root': 'v3.24' },
      h('style', null, CSS_SETTINGS),
      h('header', { className: 'csl-set-header' },
        h('div', null,
          h('h2', { className: 'csl-set-title' }, '学习模式设置'),
          h('p', { className: 'csl-set-lead' }, '按分区管理导师人设、讲义偏好、技能挂载、记忆隔离、本机 OCR 引擎与版本更新提醒。')),
        h('button', {
          type: 'button',
          className: 'csl-set-ver',
          style: { cursor: 'pointer' },
          title: '点击查看版本检测与更新提醒设置',
          onClick: () => setSection('advanced'),
        }, updData && updData.hasUpdate && updateCfg.notifyOnNewVersion !== false
          ? ('有新版本 v' + updData.latestVersion + ' · 当前 v' + currentVer)
          : ('Course Studio v' + currentVer))),
      (updData && updData.hasUpdate && updateCfg.notifyOnNewVersion !== false) ? h('div', { className: 'csl-set-banner is-ok', style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' } },
        h('span', null, '发现新版本 ', h('strong', null, 'v' + updData.latestVersion), '（当前 v' + currentVer + '），建议更新以获取最新批改讲义与功能改进。'),
        h('a', {
          className: 'csl-btn csl-btn-primary csl-btn-sm',
          href: updData.releaseUrl || meta.repoUrl || 'https://github.com/Ritual06/dsh-course-studio',
          target: '_blank',
          rel: 'noopener noreferrer',
          style: { textDecoration: 'none' },
        }, '查看新版本 ↗')) : null,
      h('div', { className: 'csl-set-shell' },
        h('nav', { className: 'csl-set-nav', role: 'tablist', 'aria-label': '学习模式设置分区' }, SETTINGS_SECTIONS.map((sec) => {
          const badge = sec.id === 'depth' ? (study.dynamic!==false?'自动':'手动')
            : sec.id === 'skills' ? String(enabledSkills.length)
            : sec.id === 'persona' && learnedPrefs.length ? String(learnedPrefs.length)
            : null;
          return h('button', {
            key: sec.id,
            type: 'button',
            role: 'tab',
            'aria-selected': section === sec.id ? 'true' : 'false',
            'data-settings-tab': sec.id,
            className: 'csl-set-nav-btn' + (section === sec.id ? ' is-active' : ''),
            onClick: () => setSection(sec.id),
          }, h('span', null, sec.label), badge ? h('span', { className: 'csl-set-nav-badge' }, badge) : null);
        })),
        panelContent),
      save.message ? h('div', { className: 'csl-set-banner ' + (save.state === 'error' ? 'is-err' : save.state === 'saved' ? 'is-ok' : ''), role: 'status' },
        h('strong', null, save.message),
        hintParts.length ? h('div', { style: { marginTop: '4px' } }, hintParts.join(' ｜ ')) : null) : null,
      h('footer', { className: 'csl-set-footer' },
        h('div', { className: 'csl-set-footer-left' },
          h('button', { type: 'button', className: 'csl-btn', onClick: resetAll }, '恢复默认设置'),
          isDirty ? h('span', { className: 'csl-badge csl-badge-warn' }, '有未保存的修改') : null),
        h('div', { className: 'csl-set-footer-right' },
          h('button', { type: 'button', className: 'csl-btn', disabled: !isDirty || save.state === 'saving', onClick: discardChanges }, '取消修改'),
          h('button', { type: 'button', className: 'csl-btn csl-btn-primary', disabled: save.state === 'saving', onClick: commit }, save.state === 'saving' ? '保存中…' : '保存设置'),
          props && typeof props.close === 'function' ? h('button', { type: 'button', className: 'csl-btn', onClick: () => props.close() }, '完成') : null)));
  }

  return {
    name: 'dsh-course-studio-rich-chat',
    inject: ['slots'],
    // Exposed for focused renderer tests; not a DSH slot or global API.
    testApi: {
      studioStyles: CSS_FINAL, samplePolyline, quizDraft, Quiz, LessonCard, LessonFence, LessonSettingsPage,
      normalizeAppearance, detectHostTheme, detectBeautifyActive, resolveAppearance,
      getAppearanceConfig, setAppearanceConfig,
      normalizeLesson, normalizeChallenge, extractLegacyGivens, ChallengeBlock,
      normalizeGrading, normalizeMistakes, normalizeStats, normalizeProgress, normalizeActions,
      GradingSummaryCard, MistakeReviewList, LearningStatsCard, CourseProgressCard, ContinueActionBar, UpdateNoticeBanner,
      parseLesson, normalizeFigure, figureSrc, renderRich, renderSymbol, renderKatexHtml,
      MathView, MathBlock, cleanMathSource, normalizeMathSource, auditMathStyle,
      normalizeVisual, timelineActiveRows, layoutTimelineMarkers, sharedTimelineMarkers,
      TimelineMarkerRail, formatTimelineClock, shortTimelineLabel, VisualBlock, TimelineVisual,
      FlowVisual, CompareVisual, LanesVisual, LabVisual, labScene, labApply, compilePlotExpr,
      createHostBridge,
      COMPANION_TITLE, COMPANION_GREETING, COMPANION_PERSONAS, resolveCompanionGreeting,
      normalizeSideChatConfig, getSideChatConfig, setSideChatConfig,
      isLearningMainSession, findExistingCompanionChild, ensureCompanionOpen, resetCompanionAutoState,
      hideInheritedHistory,
      CompanionSlot, CompanionGreetingController, CompanionAutoOpener, CompanionHeaderButton,
    },
    apply(ctx) {
      activeHostBridge = createHostBridge(ctx);
      hostCtx = ctx || null;
      hostThemeService = null;
      SIDE_CHAT_STATE.officialRemoteFork = null;
      SIDE_CHAT_STATE.fallbackTabReady = false;
      resetCompanionAutoState();
      getHostThemeService();
      ensureHostThemeObserver();
      ensureAppearanceLoaded();
      if (ctx && typeof ctx.on === 'function') {
        try {
          const offTheme = ctx.on('theme/change', () => notifyAppearance());
          if (typeof ctx.effect === 'function' && typeof offTheme === 'function') {
            ctx.effect(() => () => { try { offTheme(); } catch (e) {} });
          }
        } catch (e) { /* 低版本宿主可能无 theme/change 事件 */ }
      }
      ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
        name: 'conversation.chat.markdown.fence',
        key: 'enhance-lesson',
        id: 'dsh-course-studio/enhance-lesson',
      }, LessonFence));
      for (const [name,component] of [['conversation.input.overlay',DepthTrigger],['conversation.input.model.options',DepthOption]]) {
        ctx.slots.inject(name,()=>ctx.slots.register({ name,id:'course-studio/depth',order:-100 },component));
      }
      // 学习模式专属「伴读」控制位：主会话自动弹出原生侧边对话、伴读侧会话挂载默认首条欢迎消息，非学习模式完全静默。
      ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
        name: 'conversation.input.overlay',
        id: 'course-studio/companion',
        order: -95,
      }, CompanionSlot));
      // 主会话右上角工具栏「伴读」按钮：点 × 关闭伴读后可随时一键重新打开，非学习模式完全不渲染。
      ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
        name: 'conversation.session.header.utilities',
        id: 'course-studio/companion-header',
        order: 5,
        inject: (sessionId) => ({ sessionId }),
      }, CompanionHeaderButton));
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'course-studio',
        order: 35,
        label: () => '学习模式',
      }, LessonSettingsPage));

      // 可选绑定 DSH alpha.4+ 的官方 remote.sidechat.fork（缺省时自动回退到 ctx.sessions.fork）
      try {
        if (ctx && typeof ctx.inject === 'function') {
          ctx.inject(['remote.sidechat'], (rctx) => {
            const remoteSidechat = rctx && typeof rctx.get === 'function' ? rctx.get('remote.sidechat') : null;
            if (remoteSidechat && typeof remoteSidechat.fork === 'function') {
              SIDE_CHAT_STATE.officialRemoteFork = (sid) => remoteSidechat.fork(sid);
              return () => { SIDE_CHAT_STATE.officialRemoteFork = null; };
            }
            return () => {};
          });
        }
      } catch (e) { /* 低版本宿主无 remote.sidechat 时使用 ctx.sessions.fork */ }

      // 降级保障：若宿主未安装 @deepseek-ai/dsh-client-ui-sidechat，仍提供与原生完全一致的嵌入式「伴读」标签。
      // 刻意不注册 guide 卡片，确保非学习模式的右侧栏「开始」页绝不显示伴读。
      try {
        if (ctx && typeof ctx.inject === 'function') {
          ctx.inject(['resources', 'sessions', 'sidebarRightTabs'], (sctx) => {
            const resources = sctx && typeof sctx.get === 'function' ? sctx.get('resources') : null;
            const sessions = sctx && typeof sctx.get === 'function' ? sctx.get('sessions') : null;
            const tabs = sctx && typeof sctx.get === 'function' ? sctx.get('sidebarRightTabs') : null;
            if (!resources || !sessions || !tabs) return () => {};
            SIDE_CHAT_STATE.fallbackTabReady = true;
            const offRes = resources.register(createFallbackCompanionResourceProvider(sessions));
            const offTab = tabs.register({
              id: FALLBACK_COMPANION_TAB_ID,
              kind: FALLBACK_COMPANION_KIND,
              patterns: [FALLBACK_COMPANION_PREFIX + '**'],
              canOpen: (addr) => parseFallbackCompanionAddress(addr) !== undefined,
              title: () => COMPANION_TITLE,
            });
            return () => {
              SIDE_CHAT_STATE.fallbackTabReady = false;
              try { if (typeof offTab === 'function') offTab(); } catch (e) {}
              try { if (typeof offRes === 'function') offRes(); } catch (e) {}
            };
          });
        }
      } catch (e) { /* ignore when host lacks sidebarRightTabs */ }

      ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: FALLBACK_COMPANION_TAB_ID,
        children: { 'course-companion.conversation': { kind: 'single', scope: 'session' } },
      }, CompanionFallbackTab));
      ctx.slots.inject('course-companion.conversation', () => ctx.slots.register({
        name: 'course-companion.conversation',
      }, CompanionFallbackConversation));
      ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab.title',
        key: FALLBACK_COMPANION_TAB_ID,
      }, CompanionFallbackTitle));
    },
  };
}
