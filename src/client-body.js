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
`;

  const PALETTES = {
    teal: { a: '#32a8cc', b: '#32a8cc' },
    amber: { a: '#efa24c', b: '#efa24c' },
    violet: { a: '#ad81da', b: '#ad81da' },
    rose: { a: '#ff7e91', b: '#ff7e91' },
  };
  const SCENE = [
    { label: '高光', input: 245 },
    { label: '亮部', input: 190 },
    { label: '中调', input: 110 },
    { label: '暗部', input: 28 },
    { label: '深影', input: 6 },
  ];
  const TYPE_LABEL = { single: '单选', multiple: '多选', multi: '多选', number: '计算', numeric: '计算', text: '简答' };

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
    const gridLines = [0, 64, 128, 192, 255].map(v => h('line', { key: 'x' + v, x1: px(v), x2: px(v), y1: y0, y2: y1, stroke: '#484848', strokeWidth: .65 }));
    const yLines = [0, 64, 128, 192, 255].map(v => h('line', { key: 'y' + v, x1: x0, x2: x1, y1: py(v), y2: py(v), stroke: '#484848', strokeWidth: .65 }));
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
            h('text', { x: x0, y: y1 + 13, fontSize: 8.5, fill: '#bbb', fontFamily: 'system-ui, sans-serif' }, '输入 0'),
            h('text', { x: x1, y: y1 + 13, fontSize: 8.5, fill: '#bbb', textAnchor: 'end', fontFamily: 'system-ui, sans-serif' }, '输入 255'),
            h('text', { x: x1 - 2, y: py(255) - 4, fontSize: 8, fill: '#d39a59', textAnchor: 'end', fontFamily: 'system-ui, sans-serif' }, '输出上限 255')))),
      h('div', { className: 'csl-controls' },
        h('div', { className: 'csl-readout-row' },
          h('div', { className: 'csl-ev' }, h('span', { className: 'csl-ev-number' }, (ev >= 0 ? '+' : '') + ev.toFixed(1)), h('span', { className: 'csl-ev-unit' }, 'EV')),
          h('span', { className: 'csl-mult' }, '亮度增益 ', h('b', null, factor.toFixed(2) + '×')),
          h('button', { type: 'button', className: 'csl-reset', onClick: () => setEv(0), title: '恢复 0 EV 基准曝光' }, '复位 0 EV')),
        h('div', { className: 'csl-range-wrap' },
          h('input', { className: 'csl-range', type: 'range', min: '-3', max: '3', step: '0.1', value: ev, 'aria-label': '曝光补偿，单位 EV', 'aria-valuetext': (ev >= 0 ? '+' : '') + ev.toFixed(1) + ' EV', onChange: event => setEv(Number(event.target.value)), style: { '--p': p } })),
        h('div', { className: 'csl-ticks' }, ['−3 欠曝', '−1.5', '0 基准', '+1.5', '+3 过曝'].map((x, i) => h('span', { key: i }, x)))),
      h('div', { className: 'csl-status-row' },
        h('div', { className: 'csl-status' + (highCount || lowCount ? ' warn' : ''), role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'csl-status-icon', style: { background: 'transparent' } }, h(Icon, { name: highCount || lowCount ? 'alert' : 'check', size: 17 })),
          h('span', null, status + ' ') ))
    );
  }

  function quizDraft(questions, answers) {
    const normalized = questions.map((q, index) => {
      const value = answers[q.key];
      const filled = Array.isArray(value) ? value.length > 0 : isFilled(value);
      const invalid = q.type === 'number' && filled && parseNumericAnswer(value) == null;
      return { ...q, index, value, invalid, answered: filled && !invalid };
    });
    const pending = normalized.filter(q => !q.answered).map(q => q.index + 1);
    const answerText = normalized.filter(q => q.answered).map(q =>
      '第' + (q.index + 1) + '题：' + (Array.isArray(q.value) ? q.value.join('') : String(q.value).trim())
    ).join('；');
    return { normalized, pending, answerText, canCopy: !!answerText && !normalized.some(q => q.invalid) };
  }

  function Quiz(props) {
    const quiz = props.quiz || {};
    const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
    const [answers, setAnswers] = useState({});
    const [copyState, setCopyState] = useState('idle');
    function choose(q, key) {
      setCopyState('idle');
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
      setCopyState('idle');
      setAnswers(prev => Object.assign({}, prev, { [q.key]: value }));
    }
    const { normalized, pending, answerText, canCopy } = quizDraft(questions, answers);
    const done = normalized.length - pending.length;
    const intro = normalized.length === 1 && String(quiz.prompt || '').trim() === String(normalized[0].prompt || '').trim() ? '' : quiz.prompt;
    async function copyAnswers() {
      if (!canCopy) return;
      try {
        if (globalThis.navigator && globalThis.navigator.clipboard && globalThis.navigator.clipboard.writeText) {
          await globalThis.navigator.clipboard.writeText(answerText);
          setCopyState('copied');
          return;
        }
      } catch (error) { /* fall through to manual copy guidance */ }
      setCopyState('manual');
    }
    return h('section', { className: 'csl-quiz', 'aria-label': quiz.title || '随堂检验' },
      h('div', { className: 'csl-quiz-head' },
        h('div', { className: 'csl-quiz-badge' }, h(Icon, { name: 'quiz', size: 18 })),
        h('div', null,
          h('h3', { className: 'csl-quiz-title' }, quiz.title || '随堂检验'),
          intro ? h('p', { className: 'csl-quiz-prompt' }, renderRich(intro, 'quiz-intro')) : null)),
      h('div', { className: 'csl-questions' }, normalized.map(q => {
        const multiple = q.type === 'multiple';
        const number = q.type === 'number';
        return h('div', { key: q.key, className: 'csl-question' },
          h('div', { className: 'csl-question-meta' }, h('span', { className: 'csl-qno' }, String(q.index + 1)), h('span', { className: 'csl-qtype' }, TYPE_LABEL[q.type] || '单选')),
          h('p', { className: 'csl-qprompt' }, renderRich(q.prompt, 'q' + q.index)),
          number ? h('div', null, h('input', { className: 'csl-num-input', 'aria-invalid': q.invalid, type: 'text', inputMode: 'decimal', placeholder: q.placeholder || '输入你的数值', 'aria-label': '第' + (q.index + 1) + '题作答', value: q.value == null ? '' : q.value, onChange: event => setNumber(q, event.target.value) }),
            q.invalid ? h('div', { role: 'status', style: { color: 'var(--csl-a)', fontSize: '13px' } }, '请输入一个有效数字，例如 7.32 或 1,000。') : null) :
          h('div', { className: 'csl-options', role: multiple ? 'group' : 'radiogroup', 'aria-label': '第' + (q.index + 1) + '题选项' }, (q.options || []).map((option, oi) => {
            const key = typeof option === 'object' && option ? option.key || option.label || String.fromCharCode(65 + oi) : String.fromCharCode(65 + oi);
            const rawText = typeof option === 'object' && option ? (option.text || option.label || '') : String(option);
            const text = rawText.replace(/^[A-H][.、:：]\s*/, '');
            const selected = multiple ? Array.isArray(q.value) && q.value.includes(key) : q.value === key;
            return h('button', { key, type: 'button', className: 'csl-opt' + (selected ? ' is-selected' : ''), role: multiple ? 'checkbox' : 'radio', 'aria-checked': selected ? 'true' : 'false', onClick: () => choose(q, key) },
              h('span', { className: 'csl-opt-key' }, key), h('span', { className: 'csl-opt-text' }, renderRich(text, 'opt' + q.index + '-' + oi)));
          })));
      })),
      h('div', { className: 'csl-quiz-foot' },
        h('div', { className: 'csl-draft', role: 'status', 'aria-live': 'polite' },
          h('b', null, '草稿 ' + done + '/' + normalized.length), pending.length ? ' · 待完成第 ' + pending.join('、') + ' 题' : ' · 已答齐，发送给导师后统一判分',
          answerText ? h('span', { className: 'csl-answer-preview' }, '我的答案：' + answerText) : h('span', { className: 'csl-answer-preview' }, '选好后复制答案，再发送给导师统一交卷。'),
          copyState === 'copied' ? h('span', { style: { display: 'block', color: 'var(--csl-a)', marginTop: '2px' } }, '已复制。现在粘贴到下方输入框并发送。') : null,
          copyState === 'manual' ? h('span', { style: { display: 'block', color: '#ffd0a8', marginTop: '2px' } }, '剪贴板不可用，请照上方的“我的答案”手动输入。') : null),
        h('button', { type: 'button', className: 'csl-submit', disabled: !canCopy, onClick: copyAnswers },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '6px' } }, h(Icon, { name: copyState === 'copied' ? 'check' : 'copy', size: 14 }), copyState === 'copied' ? '已复制答案' : copyState === 'manual' ? '请手动输入' : normalized.some(q => q.invalid) ? '请先修正数值' : pending.length ? '复制部分答案' : '复制我的答案'))));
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
  function normalizeVisual(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const type = String(raw.type || '').toLowerCase();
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
      experiment:'参数实验', state:'状态转换', simulation:'逐步推演', scheduler:'调度实验', paging:'页面置换',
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
  function TimelineVisual(props) {
    const visual = props.visual;
    const [rawTime, setTime] = useState(visual.start);
    const time = Math.max(0, Math.min(visual.max, Number.isFinite(rawTime) ? rawTime : visual.start));
    const events = new Set([0, visual.max]);
    for (const track of visual.tracks) {
      for (const marker of track.markers) events.add(marker.at);
      for (const row of track.rows) for (const seg of row.segments) { events.add(seg.from); events.add(seg.to); }
    }
    const ordered = [...events].sort((a, b) => a - b);
    const prev = ordered.filter(t => t < time).at(-1);
    const next = ordered.find(t => t > time);
    const fmt = compactNumber;
    const ticks = [0, .25, .5, .75, 1].map(part => visual.max * part);
    const toneNames = { compute: 'CPU 计算', io: '输入 / 输出', wait: '等待', system: '系统', done: '完成', idle: '空闲' };
    const presentTones = [];
    visual.tracks.forEach(track => track.rows.forEach(row => row.segments.forEach(seg => {
      if (toneNames[seg.tone] && !presentTones.includes(seg.tone)) presentTones.push(seg.tone);
    })));
    // 把图例限定在本图实际出现的状态，让颜色一眼有名字，而不是靠猜。
    const hasSeries = visual.tracks.some(track => track.rows.some(row => row.segments.some(seg => seg.series)));
    const legend = !hasSeries && presentTones.length > 1
      ? h('div', { className: 'csl-tl-legend', 'aria-label': '时间轴颜色图例' }, presentTones.map(tone =>
          h('span', { key: tone, className: 'csl-tl-legend-item' },
            h('i', { className: 'csl-tl-legend-dot tone-' + tone, 'aria-hidden': true }), toneNames[tone])))
      : null;
    // 多轨展示时，共用同组时间点只在最上方说明一次；竖线仍贯穿每条轨道，重复的红字不再出现。
    const sharedMarkers = sharedTimelineMarkers(visual.tracks);
    const sharedRail = sharedMarkers.length ? h(TimelineMarkerRail, { markers: sharedMarkers, jump: setTime, max: visual.max, shared: true }) : null;
    const trackNodes = visual.tracks.map((track, ti) => {
      const rows = track.rows.map((row, ri) => {
        const segments = row.segments.map((seg, si) => {
          const active = time >= seg.from && (time < seg.to);
          const style = { left: (seg.from / visual.max * 100) + '%', width: ((seg.to - seg.from) / visual.max * 100) + '%' };
          return h('div', {
            key: si, 'data-series': seg.tone === 'compute' ? seg.series : '', className: 'csl-tl-seg tone-' + seg.tone + (active ? ' is-active' : ''), style,
            title: fmt(seg.from) + '–' + fmt(seg.to) + ' ' + visual.unit + ' · ' + seg.label,
          }, h('span', null, renderRich(seg.label, 'tlseg' + ti + '-' + ri + '-' + si)));
        });
        const markers = track.markers.map((marker, mi) => h('span', {
          key: 'marker' + mi, className: 'csl-tl-marker', style: { left: (marker.at / visual.max * 100) + '%' },
        }));
        return h('div', { key: ri, className: 'csl-tl-row' },
          h('span', { className: 'csl-tl-rowlabel', title: row.label }, row.label),
          h('div', { className: 'csl-tl-lane' },
            ...segments, ...markers,
            h('span', { className: 'csl-tl-cursor', style: { left: (time / visual.max * 100) + '%' }, 'aria-hidden': true })));
      });
      return h('div', { key: ti, className: 'csl-tl-track' },
        h('div', { className: 'csl-tl-track-head' },
          h('span', { className: 'csl-tl-track-name' }, renderRich(track.name, 'tltrack' + ti)),
          track.total ? h('span', { className: 'csl-tl-total' + (/超期|逾期|错过|未满足/.test(track.total) ? ' is-late' : /满足期限|按时完成/.test(track.total) ? ' is-ontime' : '') }, renderRich(track.total, 'tltotal' + ti)) : null),
        sharedMarkers.length ? null : h(TimelineMarkerRail, { markers: track.markers, jump: setTime, max: visual.max }),
        ...rows);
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
        h('div', { className: 'csl-tl-clock' }, h('b', null, fmt(time)), h('span', null, '/ ' + fmt(visual.max) + ' ' + visual.unit)),
        h('span', { className: 'csl-tl-clockhint' }, visual.tracks.some(track => track.markers.length) ? '点标注或逐事件观察' : '拖动或逐事件观察')),
      legend,
      h('div', { className: 'csl-tl-tracks' }, sharedRail, ...trackNodes, axis),
      h('div', { className: 'csl-tl-scrub' },
        h('div', { className: 'csl-tl-scrub-head' }, h('span', null, '模拟时钟'), h('span', null, '← 拖动观察 · 方向键微调 →')),
        h('input', {
          type: 'range', className: 'csl-tl-range', min: 0, max: visual.max, step: 'any', value: time,
          onKeyDown: event => {
            const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
            if (delta) { event.preventDefault(); setTime(Number(fmt(Math.max(0, Math.min(visual.max, time + delta * visual.step))))); }
          },
          'aria-label': '模拟时钟，拖动观察：' + visual.title,
          'aria-valuetext': fmt(time) + ' ' + visual.unit,
          'data-visual-control': 'timeline',
          onChange: event => {
            const value = Number(event.currentTarget.value);
            setTime(value === visual.max ? value : Math.min(visual.max, Number(fmt(Math.round(value / visual.step) * visual.step))));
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
            step: String(control.step), value: String(value), 'aria-label': control.label, 'aria-valuetext': readout,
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
    floor: Math.floor, ceil: Math.ceil, round: Math.round,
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
          style: { paintOrder: 'stroke', stroke: '#141a1e', strokeWidth: 5, strokeLinejoin: 'round' },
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
    const doc = '<!doctype html><html><head><meta charset="utf-8">'
      + '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https:; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; font-src data:; connect-src \'none\'">'
      + '<style>html,body{margin:0;height:100%;background:#12171a;color:#ececec;font:14px/1.6 "Noto Sans SC","Microsoft YaHei UI",system-ui,sans-serif}*{box-sizing:border-box}</style>'
      + '</head><body>' + visual.html + '</body></html>';
    return h('section', { className: 'csl-visual csl-visual-html', 'data-visual': 'html' },
      h(VisualHeader, { visual }),
      h('iframe', {
        className: 'csl-html-frame', title: visual.title, sandbox: 'allow-scripts',
        srcDoc: doc, style: { height: visual.height + 'px', background: '#12171a' },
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

  function VisualBlock(props) {
    const visual = props.visual;
    if (!visual) return null;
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

  function normalizeLesson(data) {
    const thesis = typeof data.thesis === 'string'
      ? { label: '一句话抓本质', text: data.thesis, figure: null }
      : { label: (data.thesis && data.thesis.label) || '一句话抓本质', text: (data.thesis && data.thesis.text) || '', figure: normalizeFigure(data.thesis && data.thesis.figure) };
    const formula = data.formula && data.formula.expr ? Object.assign({}, data.formula, { figure: normalizeFigure(data.formula.figure) }) : null;
    const points = Array.isArray(data.points) ? data.points.filter(x => x && (x.text || x.title || x.conclusion || x.figure || x.visual || (Array.isArray(x.steps) && x.steps.length))).map(point => ({
      title: point.title || '',
      subtitle: point.subtitle || '',
      text: point.text || '',
      steps: Array.isArray(point.steps) ? point.steps.map(step => typeof step === 'string' ? { text: step, math: '' } : { text: (step && (step.text || step.label)) || '', math: (step && step.math) || '' }).filter(step => step.text || step.math) : [],
      conclusion: point.conclusion || '',
      expand: point.expand || '',
      figure: normalizeFigure(point.figure),
      visual: normalizeVisual(point.visual),
    })) : [];
    const rawTrap = data.trap;
    const trap = rawTrap && typeof rawTrap === 'object'
      ? { title: rawTrap.title || '易错辨析', text: rawTrap.text || '', figure: normalizeFigure(rawTrap.figure) }
      : rawTrap ? { title: '易错辨析', text: String(rawTrap), figure: null } : null;
    const lab = data.lab && (data.lab.type === 'exposure' || data.lab.type === 'clipping') ? data.lab : null;
    const quiz = data.quiz && Array.isArray(data.quiz.questions) && data.quiz.questions.length ? data.quiz : null;
    return { thesis, formula, points, trap, lab, quiz };
  }
  function isFilled(value) { return typeof value === 'string' ? value.trim().length > 0 : value != null; }

  function LessonCard(props) {
    const data = props.data || {};
    const palette = PALETTES[data.accent] || PALETTES.teal;
    const view = normalizeLesson(data);
    const points = view.points;
    const pointBlocks = points.map((point, i) => {
      const steps = point.steps.length
        ? h('ol', { className: 'csl-steps' }, point.steps.map((step, si) =>
            h('li', { key: si, className: 'csl-step' },
              h('span', { className: 'csl-step-no', 'aria-hidden': true }, String(si + 1)),
              h('span', { className: 'csl-step-copy' },
                step.text ? h('span', { className: 'csl-step-text' }, renderRich(step.text, 'step' + i + '-' + si)) : null,
                step.math ? h(MathBlock, { source: step.math, className: 'csl-step-math' }) : null))))
        : null;
      const visual = point.visual ? h(ZoomFrame, { visual: point.visual }) : null;
      return h('section', { key: i, className: 'csl-panel csl-point' },
        point.title ? h('div', { className: 'csl-point-head' },
          h('span', { className: 'csl-point-index', 'aria-hidden': true }, String(i + 1).padStart(2, '0')),
          h('div', { className: 'csl-point-title-block' },
            h('h2', { className: 'csl-point-title' }, renderRich(point.title, 'pointtitle' + i)),
            point.subtitle ? h('p', { className: 'csl-point-sub' }, renderRich(point.subtitle, 'pointsub' + i)) : null)) : null,
        h('div', { className: 'csl-point-copy' },
          point.text ? h('p', { className: 'csl-point-text' }, renderRich(point.text, 'point' + i)) : null,
          visual,
          steps && (point.expand || point.steps.length >= 3)
            ? h('details', { className: 'csl-more' }, h('summary', null, point.expand || '逐步看推导', h('span', null, point.steps.length + ' 步')), steps)
            : steps,
          point.conclusion ? h('p', { className: 'csl-point-conclusion' }, renderRich(point.conclusion, 'concl' + i)) : null),
        point.figure ? h(Figure, { figure: point.figure }) : null);
    });
    return h('article', { className: 'csl-root', style: { '--csl-a': palette.a } },
      h('style', null, CSS_FINAL),
      h('div', { className: 'csl-paper' }, h('div', { className: 'csl-shell' },
        h('header', { className: 'csl-hero' },
          h('div', { className: 'csl-eyebrow' }, data.eyebrow || '学习模式'),
          h('h1', { className: 'csl-title' }, renderRich(data.title || '本节讲解', 'title')),
          data.subtitle ? h('p', { className: 'csl-subtitle' }, renderRich(data.subtitle, 'subtitle')) : null),
        h('div', { className: 'csl-body' },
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
          view.quiz ? h(Quiz, { key: JSON.stringify(view.quiz.questions), quiz: view.quiz }) : null))));
  }

  function parseLesson(raw) {
    let source = String(raw == null ? '' : raw).trim();
    source = source.replace(/^```(?:json|enhance-lesson)?\s*/i, '').replace(/\s*```$/, '');
    try { return JSON.parse(source); } catch (error) { /* tolerate trailing commas from generated JSON */ }
    try { return JSON.parse(source.replace(/,\s*([}\]])/g, '$1')); } catch (error) { return null; }
  }

  function LessonFence(props) {
    if (props.streaming) {
      return h('div', { className: 'csl-root' }, h('style', null, CSS_FINAL), h('div', { className: 'csl-loading', role: 'status' }, '正在整理讲解…'));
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
        const t = String(next.type || 'single').toLowerCase();
        next.type = ['multiple', 'multi', 'checkbox'].includes(t) ? 'multiple' : ['number', 'numeric', 'calc'].includes(t) ? 'number' : 'single';
        return next;
      }) });
    }
    return h(LessonCard, { data: normalized });
  }

  // 设置 → 学习模式：只改导师侧参数与提示词补充；讲义渲染始终支持新记号。
  const CSS_SETTINGS = `
.csl-set{display:flex;flex-direction:column;gap:16px;padding:4px 0 8px;font-size:14px;line-height:1.7;color:inherit}
.csl-set-title{margin:0;font-size:18px;font-weight:650}
.csl-set-lead{margin:0;opacity:.75;font-size:13.5px;line-height:1.7}
.csl-set-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.csl-set-row>span{flex:1 1 auto;min-width:0}
.csl-set-col{flex-direction:column;align-items:stretch;gap:6px}
.csl-set-row small{flex:1 1 100%;opacity:.62;font-size:12.5px;line-height:1.6}
.csl-set textarea,.csl-set input[type=number],.csl-set select{width:100%;box-sizing:border-box;font:inherit;color:inherit;background:rgba(127,127,127,.08);border:1px solid rgba(127,127,127,.34);border-radius:8px;padding:8px 10px}
.csl-set textarea{resize:vertical;min-height:118px;line-height:1.7}
.csl-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px 18px}
.csl-set-grid .csl-set-row{display:flex}
.csl-set-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding-top:4px}
.csl-set-save{font:inherit;font-weight:600;padding:8px 18px;border-radius:8px;border:1px solid rgba(127,127,127,.4);background:#2f6fed;color:#fff;cursor:pointer}
.csl-set-save:disabled{opacity:.6;cursor:default}
.csl-set-close{font:inherit;padding:8px 16px;border-radius:8px;border:1px solid rgba(127,127,127,.4);background:transparent;color:inherit;cursor:pointer}
.csl-set-ok{color:#3aa675;font-size:13px}
.csl-set-error{color:#d9534f;font-size:13px}
.csl-set-muted{opacity:.7}
.csl-set-rows{margin:0;padding:10px 14px 12px;border:1px solid rgba(127,127,127,.25);border-radius:10px;display:flex;flex-direction:column;gap:8px}
.csl-set-rows>legend{padding:0 6px;font-size:12.5px;font-weight:600;opacity:.7}
`;
  function LessonSettingsPage(props) {
    const [snap, setSnap] = useState({ state: 'loading', error: '' });
    const [draft, setDraft] = useState(null);
    const [save, setSave] = useState({ state: 'idle', message: '' });
    useEffect(() => {
      let alive = true;
      fetch('/course-studio/api/settings', { credentials: 'same-origin', cache: 'no-store' })
        .then(async (response) => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
        .then((data) => { if (!alive) return; setDraft(data.values || {}); setSnap({ state: 'ready', error: '' }); })
        .catch((error) => { if (!alive) return; setSnap({ state: 'error', error: String((error && error.message) || error) }); });
      return () => { alive = false; };
    }, []);
    const patch = (key, value) => setDraft((current) => Object.assign({}, current, { [key]: value }));
    const commit = async () => {
      setSave({ state: 'saving', message: '' });
      try {
        const response = await fetch('/course-studio/api/settings', {
          method: 'POST', credentials: 'same-origin',
          headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(draft),
        });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        setDraft(data.values || {});
        setSave({ state: 'saved', message: '已保存，下一轮对话生效' });
      } catch (error) {
        setSave({ state: 'error', message: '保存失败：' + String((error && error.message) || error) });
      }
    };
    if (snap.state === 'loading') return h('div', { className: 'csl-set' }, h('style', null, CSS_SETTINGS), h('p', { className: 'csl-set-muted' }, '正在读取设置…'));
    if (snap.state === 'error') return h('div', { className: 'csl-set' }, h('style', null, CSS_SETTINGS),
      h('p', { className: 'csl-set-error' }, '设置读取失败：' + snap.error),
      h('p', { className: 'csl-set-muted' }, '刷新当前页面可重试；如果刚安装，请先完全重启 DSH。'));
    const values = draft || {};
    return h('div', { className: 'csl-set' },
      h('style', null, CSS_SETTINGS),
      h('h2', { className: 'csl-set-title' }, '学习模式'),
      h('p', { className: 'csl-set-lead' }, '这里改导师的讲授习惯与检索默认值，保存后下一轮对话生效。讲义里的红蓝术语标记由导师按下面的规则写。'),
      h('label', { className: 'csl-set-row csl-set-col' },
        h('span', null, '导师提示词补充'),
        h('textarea', { rows: 7, value: values.coachAppend || '', placeholder: '例如：多用对比表；先给反例再给定义；公式后面跟一个手算例子。', onChange: (event) => patch('coachAppend', event.target.value) }),
        h('small', null, '追加在导师系统提示词末尾，留空表示不追加。')),
      h('label', { className: 'csl-set-row' },
        h('input', { type: 'checkbox', checked: !!values.highlightKeys, onChange: (event) => patch('highlightKeys', event.target.checked) }),
        h('span', null, '讲义用红蓝标记关键术语'),
        h('small', null, '<red>关键术语</red> / <blue>定义</blue>，每小节 1–3 处，只标词语。')),
      h('label', { className: 'csl-set-row' },
        h('input', { type: 'checkbox', checked: !!values.pointSubtitle, onChange: (event) => patch('pointSubtitle', event.target.checked) }),
        h('span', null, '小节显示「追问句」副标题'),
        h('small', null, '主标题写概念全称，副标题写读者会追问的一句话。')),
      h('label', { className: 'csl-set-row' },
        h('input', { type: 'checkbox', checked: !!values.skills, onChange: (event) => patch('skills', event.target.checked) }),
        h('span', null, '加载本机其它技能'),
        h('small', null, '默认关闭：学习模式只带讲义规范技能。打开后，~/.dsh/skills 与 ~/.agents/skills 里的技能会出现在技能目录，保存即刻生效。')),
      h('fieldset', { className: 'csl-set-rows' },
        h('legend', null, '上下文注入'),
        h('p', { className: 'csl-set-lead' }, '默认只保留技能目录。长期记忆、PTC 说明这类其它插件的动态注入对学习模式没有帮助，还会把别处的记忆带进讲解；需要时在这里单独打开。'),
        h('label', { className: 'csl-set-row' },
          h('input', { type: 'checkbox', checked: !!(values.injections && values.injections['skill-catalog']), onChange: (event) => patch('injections', Object.assign({}, values.injections, { 'skill-catalog': event.target.checked })) }),
          h('span', null, '技能目录'),
          h('small', null, '告诉导师当前有哪些技能可用；关掉后仍可在提示词里直接点名技能。')),
        h('label', { className: 'csl-set-row' },
          h('input', { type: 'checkbox', checked: !!(values.injections && values.injections['memos-local-memory']), onChange: (event) => patch('injections', Object.assign({}, values.injections, { 'memos-local-memory': event.target.checked })) }),
          h('span', null, '长期记忆插件注入'),
          h('small', null, '把其它会话的记忆带进学习上下文；默认关闭，避免无关旧事干扰讲解。')),
        h('label', { className: 'csl-set-row' },
          h('input', { type: 'checkbox', checked: !!(values.injections && values.injections['ptc-mode']), onChange: (event) => patch('injections', Object.assign({}, values.injections, { 'ptc-mode': event.target.checked })) }),
          h('span', null, 'PTC 代码执行说明'),
          h('small', null, '学习模式的工具白名单里没有代码执行，这段说明用不上；默认关闭。'))),
      h('div', { className: 'csl-set-grid' },
        h('label', { className: 'csl-set-row csl-set-col' }, h('span', null, '默认检索条数'), h('input', { type: 'number', min: 1, max: 6, value: values.searchLimit, onChange: (event) => patch('searchLimit', Number(event.target.value)) })),
        h('label', { className: 'csl-set-row csl-set-col' }, h('span', null, '片段估算上限（token）'), h('input', { type: 'number', min: 0, max: 4096, step: 32, value: values.budget, onChange: (event) => patch('budget', Number(event.target.value)) }), h('small', null, '0 表示按查询长度自动：短词 370、长提问 900。')),
        h('label', { className: 'csl-set-row csl-set-col' }, h('span', null, '导入课件默认 OCR'), h('select', { value: values.ocr || 'auto', onChange: (event) => patch('ocr', event.target.value) },
          h('option', { value: 'auto' }, '自动（仅少字页）'),
          h('option', { value: 'all' }, '全部页'),
          h('option', { value: 'off' }, '关闭'))),
        h('label', { className: 'csl-set-row csl-set-col' }, h('span', null, '默认严格过滤弱证据'), h('input', { type: 'checkbox', checked: !!values.strict, onChange: (event) => patch('strict', event.target.checked) }))),
      h('div', { className: 'csl-set-actions' },
        h('button', { type: 'button', className: 'csl-set-save', disabled: save.state === 'saving', onClick: commit }, save.state === 'saving' ? '保存中…' : '保存'),
        save.message ? h('span', { className: save.state === 'error' ? 'csl-set-error' : 'csl-set-ok' }, save.message) : null,
        props && typeof props.close === 'function' ? h('button', { type: 'button', className: 'csl-set-close', onClick: () => props.close() }, '完成') : null));
  }

  return {
    name: 'dsh-course-studio-rich-chat',
    inject: ['slots'],
    // Exposed for focused renderer tests; not a DSH slot or global API.
    testApi: { samplePolyline, quizDraft, LessonCard, LessonSettingsPage, normalizeLesson, parseLesson, normalizeFigure, figureSrc, renderRich, renderSymbol, renderKatexHtml, MathView, MathBlock, cleanMathSource, normalizeMathSource, auditMathStyle, normalizeVisual, timelineActiveRows, layoutTimelineMarkers, sharedTimelineMarkers, TimelineMarkerRail, VisualBlock, TimelineVisual, FlowVisual, CompareVisual, LanesVisual, LabVisual, labScene, labApply, compilePlotExpr },
    apply(ctx) {
      ctx.slots.inject('conversation.chat.markdown.fence', () => ctx.slots.register({
        name: 'conversation.chat.markdown.fence',
        key: 'enhance-lesson',
        id: 'dsh-course-studio/enhance-lesson',
      }, LessonFence));
      ctx.slots.inject('settings.section', () => ctx.slots.register({
        name: 'settings.section',
        id: 'course-studio',
        order: 35,
        label: () => '学习模式',
      }, LessonSettingsPage));
    },
  };
}
