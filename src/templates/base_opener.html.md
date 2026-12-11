```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
<title>末日大世界 · 纯丧尸生存档案启动终端</title>
<style>
  :root {
    --bg: #1b2230;
    --bg-grid: rgba(216, 162, 74, 0.04);
    --panel: #252f42;
    --card: #2c384f;
    --input-bg: #1e2737;
    --border: #3d4c66;
    --accent: #e6b45c;
    --accent-hi: #f9df9c;
    --accent-dim: rgba(216, 162, 74, 0.16);
    --steel: #6f9cd4;
    --steel-dim: rgba(95, 135, 184, 0.16);
    --text: #f3f1ec;
    --text-strong: #ffffff;
    --muted: #b4c0d2;
    --preview-bg: #192130;
    --preview-text: #eaf2fc;
    --ok: #34d399;
    --warn: #f59e0b;
    --serif: 'Noto Serif CJK SC', 'Source Han Serif SC', 'Songti SC', 'STSong', 'PingFang SC', 'Microsoft YaHei', serif;
    --sans: -apple-system, BlinkMacSystemFont, 'Noto Sans CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
  }
  body.theme-paper {
    --bg: #ece6da;
    --bg-grid: rgba(43, 66, 96, 0.05);
    --panel: #faf7f0;
    --card: #f2ede2;
    --input-bg: #fffdf8;
    --border: #c5beb0;
    --accent: #9a7222;
    --accent-hi: #7c5914;
    --accent-dim: rgba(154, 114, 34, 0.14);
    --steel: #2b4260;
    --steel-dim: rgba(43, 66, 96, 0.12);
    --text: #242a30;
    --text-strong: #151a20;
    --muted: #606972;
    --preview-bg: #f4efe4;
    --preview-text: #1f2b38;
    --ok: #047857;
    --warn: #b45309;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: var(--sans);
    background-color: var(--bg);
    background-image:
      linear-gradient(var(--bg-grid) 1px, transparent 1px),
      linear-gradient(90deg, var(--bg-grid) 1px, transparent 1px),
      radial-gradient(ellipse at 50% 0%, rgba(95, 135, 184, 0.13) 0%, transparent 58%);
    background-size: 26px 26px, 26px 26px, 100% 340px;
    color: var(--text);
    line-height: 1.6;
    padding: 13px;
    font-size: 14px;
    -webkit-font-smoothing: antialiased;
    transition: background-color 0.2s ease, color 0.2s ease;
  }
  .wrap { max-width: 920px; margin: 0 auto; }

  .header {
    background: linear-gradient(135deg, rgba(216,162,74,0.14), rgba(95,135,184,0.12));
    border: 1px solid rgba(216,162,74,0.45);
    border-top: 3px solid var(--accent);
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 11px;
    box-shadow: 0 4px 16px rgba(0,0,0,0.22);
  }
  .header h1 {
    font-family: var(--serif);
    font-size: 1.30em;
    font-weight: 900;
    color: var(--accent-hi);
    letter-spacing: 0.04em;
    display: flex;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }
  .badge { font-family: var(--sans); font-size: 11px; padding: 2px 8px; border-radius: 99px; background: var(--accent-dim); border: 1px solid var(--accent); color: var(--accent-hi); font-weight: 700; }
  .header p { color: var(--muted); font-size: 0.87em; margin-top: 6px; }
  .toolbar { display: flex; gap: 7px; flex-wrap: wrap; margin-top: 10px; align-items: center; }

  .step-nav {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 11px;
  }
  .step-btn {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 8px 6px;
    text-align: center;
    cursor: pointer;
    transition: all 0.15s;
    color: var(--muted);
    font-size: 12px;
    font-weight: 700;
  }
  .step-btn:hover { border-color: var(--accent); color: var(--text-strong); }
  .step-btn.active {
    background: var(--accent-dim);
    border-color: var(--accent);
    color: var(--accent-hi);
  }
  .step-btn span { display: block; font-size: 10.5px; font-weight: 500; opacity: 0.82; margin-top: 2px; }

  .section {
    background: var(--panel);
    border: 1px solid var(--border);
    border-top: 2px solid var(--steel);
    border-radius: 10px;
    padding: 14px 16px;
    margin-bottom: 12px;
    box-shadow: 0 3px 12px rgba(0,0,0,0.16);
  }
  .section-title {
    font-family: var(--serif);
    font-size: 1.06em;
    font-weight: 900;
    color: var(--accent-hi);
    letter-spacing: 0.03em;
    margin-bottom: 10px;
    padding-bottom: 7px;
    border-bottom: 1px solid rgba(148,163,184,0.18);
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  .section-title small { font-family: var(--sans); font-weight: 500; color: var(--muted); font-size: 0.78em; }
  .step-tag {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: var(--accent);
    color: #11151d;
    font-family: var(--sans);
    font-size: 11px;
    font-weight: 900;
    padding: 1px 7px;
    border-radius: 5px;
    margin-right: 6px;
  }

  .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }
  .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(185px, 1fr)); gap: 9px; }
  label.field { display: flex; flex-direction: column; gap: 4px; font-size: 0.87em; color: var(--text); font-weight: 600; }
  label.field em { font-style: normal; color: var(--muted); font-weight: 400; font-size: 0.88em; margin-left: 4px; }
  input[type="text"], input[type="number"], input[type="search"], select, textarea {
    width: 100%;
    background: var(--input-bg);
    border: 1px solid var(--border);
    color: var(--text-strong);
    border-radius: 7px;
    padding: 8.5px 10px;
    font-size: 13.5px;
    font-family: var(--sans);
    outline: none;
    transition: border-color 0.15s, box-shadow 0.15s;
  }
  input::placeholder, textarea::placeholder { color: var(--muted); opacity: 0.70; font-size: 12px; }
  input:focus, select:focus, textarea:focus { border-color: var(--accent); box-shadow: 0 0 0 2px var(--accent-dim); }
  textarea { resize: vertical; min-height: 66px; line-height: 1.55; }

  .era-card {
    background: var(--input-bg);
    border: 1px solid rgba(95,135,184,0.42);
    border-left: 3px solid var(--accent);
    border-radius: 8px;
    padding: 10px 12px;
    margin-top: 10px;
    font-size: 0.88em;
    line-height: 1.60;
  }
  .era-card .era-date { font-family: var(--serif); color: var(--accent-hi); font-weight: 900; font-size: 1.02em; }
  .era-card .era-meta { color: var(--steel); font-weight: 700; margin-top: 3px; }
  .era-card .era-desc { color: var(--text); margin-top: 4px; }

  details.adv-drawer {
    margin-top: 11px;
    background: var(--input-bg);
    border: 1px dashed var(--border);
    border-radius: 8px;
    overflow: hidden;
  }
  details.adv-drawer[open] { border-style: solid; border-color: rgba(95,135,184,0.5); }
  details.adv-drawer > summary {
    padding: 9px 12px;
    cursor: pointer;
    font-size: 0.88em;
    font-weight: 700;
    color: var(--steel);
    display: flex;
    justify-content: space-between;
    align-items: center;
    user-select: none;
    list-style: none;
  }
  details.adv-drawer > summary::-webkit-details-marker { display: none; }
  details.adv-drawer .adv-body { padding: 10px 12px 12px; border-top: 1px solid var(--border); }

  .main-tabs {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    margin-bottom: 10px;
  }
  .main-tab {
    background: var(--input-bg);
    border: 1px solid var(--border);
    color: var(--text);
    padding: 8px 6px;
    border-radius: 8px;
    font-size: 12.5px;
    font-weight: 700;
    cursor: pointer;
    text-align: center;
    transition: all 0.15s;
  }
  .main-tab:hover { border-color: var(--accent); }
  .main-tab.active {
    background: var(--accent-dim);
    border-color: var(--accent);
    color: var(--accent-hi);
  }
  .main-tab small { display: block; font-size: 10.5px; font-weight: 500; opacity: 0.82; margin-top: 1px; }

  .pane { display: none; }
  .pane.active { display: block; }

  .tier-calc-box {
    background: var(--input-bg);
    border: 1px solid rgba(216,162,74,0.38);
    border-radius: 8px;
    padding: 10px 12px;
    margin-bottom: 10px;
    display: grid;
    grid-template-columns: 1.4fr 1fr;
    gap: 10px;
    align-items: center;
  }
  .tier-calc-info { font-size: 12.5px; line-height: 1.55; }
  .tier-calc-info strong { color: var(--accent-hi); font-family: var(--serif); font-size: 1.05em; }
  .tier-calc-sub { font-size: 11.5px; color: var(--muted); margin-top: 2px; }

  .preset-bar {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
    margin-bottom: 9px;
    align-items: center;
    font-size: 12px;
    color: var(--muted);
  }

  .filter-row { display: flex; gap: 7px; flex-wrap: wrap; align-items: center; margin-bottom: 9px; }
  .filter-row input[type="search"] { flex: 1 1 190px; padding: 7px 10px; font-size: 12.5px; }
  .tier-pills { display: flex; gap: 4px; flex-wrap: wrap; align-items: center; }
  .t-pill {
    background: var(--input-bg);
    border: 1px solid var(--border);
    color: var(--muted);
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.12s;
  }
  .t-pill:hover { border-color: var(--accent); color: var(--text-strong); }
  .t-pill.active { background: var(--accent-dim); border-color: var(--accent); color: var(--accent-hi); }

  .tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 9px; align-items: center; }
  .tab {
    background: var(--input-bg);
    border: 1px solid var(--border);
    color: var(--text);
    padding: 5px 10px;
    border-radius: 99px;
    font-size: 11.8px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.15s;
  }
  .tab:hover { border-color: var(--accent); }
  .tab.active { background: var(--accent-dim); border-color: var(--accent); color: var(--accent-hi); }

  .chip-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
    gap: 8px;
    max-height: 410px;
    overflow-y: auto;
    padding-right: 3px;
  }
  .chip-grid::-webkit-scrollbar { width: 6px; }
  .chip-grid::-webkit-scrollbar-track { background: var(--input-bg); border-radius: 4px; }
  .chip-grid::-webkit-scrollbar-thumb { background: var(--border); border-radius: 4px; }
  .chip {
    background: var(--card);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 9px 11px;
    cursor: pointer;
    transition: all 0.15s;
    user-select: none;
  }
  .chip:hover { border-color: var(--steel); }
  .chip.active {
    background: var(--accent-dim);
    border-color: var(--accent);
    box-shadow: 0 0 0 1px rgba(216,162,74,0.38) inset;
  }
  .chip-head { font-family: var(--serif); display: flex; justify-content: space-between; align-items: center; gap: 6px; font-weight: 700; font-size: 0.93em; color: var(--text-strong); }
  .chip-meta { font-size: 11px; color: var(--steel); font-weight: 600; margin-top: 2px; }
  .chip-desc { font-size: 11.6px; color: var(--muted); margin-top: 4px; line-height: 1.46; }

  .tier { font-family: var(--sans); font-size: 10.5px; padding: 1px 6px; border-radius: 4px; font-weight: 700; white-space: nowrap; }
  .t-ur { background: rgba(239, 68, 68, 0.22); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.58); }
  .t-sss { background: rgba(216, 162, 74, 0.22); color: #f2c45a; border: 1px solid rgba(216, 162, 74, 0.58); }
  .t-ss { background: rgba(168, 85, 247, 0.20); color: #c084fc; border: 1px solid rgba(168, 85, 247, 0.52); }
  .t-s { background: rgba(59, 130, 246, 0.20); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.52); }
  .t-a { background: rgba(16, 185, 129, 0.18); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.50); }
  .t-b { background: rgba(14, 165, 233, 0.16); color: #38bdf8; border: 1px solid rgba(14, 165, 233, 0.45); }
  .t-c { background: rgba(148, 163, 184, 0.16); color: #cbd5e1; border: 1px solid rgba(148, 163, 184, 0.42); }
  .t-d { background: rgba(120, 113, 108, 0.18); color: #a8a29e; border: 1px solid rgba(120, 113, 108, 0.42); }
  .t-charm { background: rgba(236, 72, 153, 0.18); color: #f472b6; border: 1px solid rgba(236, 72, 153, 0.50); }
  body.theme-paper .t-ur { color: #b91c1c; }
  body.theme-paper .t-sss { color: #8c600b; }
  body.theme-paper .t-ss { color: #7e22ce; }
  body.theme-paper .t-s { color: #1d4ed8; }
  body.theme-paper .t-a { color: #047857; }
  body.theme-paper .t-b { color: #0369a1; }
  body.theme-paper .t-c { color: #475569; }
  body.theme-paper .t-d { color: #57534e; }
  body.theme-paper .t-charm { color: #be185d; }

  .selected-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 10px;
    padding: 8px 10px;
    background: var(--input-bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    min-height: 38px;
    align-items: center;
  }
  .sel-pill {
    font-size: 11.5px;
    padding: 3px 8px;
    border-radius: 6px;
    background: var(--accent-dim);
    border: 1px solid var(--accent);
    color: var(--accent-hi);
    font-weight: 600;
    cursor: pointer;
  }
  .sel-pill:hover { background: rgba(239,68,68,0.22); border-color: #ef4444; }
  .empty-tip { grid-column: 1 / -1; text-align: center; padding: 18px; color: var(--muted); font-size: 12.5px; }

  .summary-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 10px;
    padding: 9px 11px;
    background: var(--input-bg);
    border: 1px solid rgba(95,135,184,0.38);
    border-radius: 8px;
    font-size: 12px;
  }
  .sum-item { padding: 2px 8px; border-radius: 5px; background: var(--card); border: 1px solid var(--border); color: var(--text); }
  .sum-item.ok { border-color: rgba(52,211,153,0.45); color: var(--ok); }
  .sum-item.warn { border-color: rgba(245,158,11,0.45); color: var(--warn); }

  .btn {
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--text-strong);
    padding: 7.5px 12px;
    border-radius: 8px;
    cursor: pointer;
    font-size: 12.2px;
    font-weight: 600;
    transition: all 0.15s;
    min-height: 34px;
  }
  .btn:hover { border-color: var(--accent); color: var(--accent-hi); }
  .btn-sm { padding: 4.5px 9px; font-size: 11.5px; min-height: 29px; }
  .btn-primary {
    background: linear-gradient(135deg, #c98a2c, #9f6718);
    border-color: #e4b15b;
    color: #fff;
    padding: 11px 20px;
    font-size: 14px;
    font-family: var(--serif);
    letter-spacing: 0.04em;
    min-height: 44px;
  }
  .btn-primary:hover { filter: brightness(1.08); color: #fff; }
  .preview-box {
    width: 100%;
    min-height: 215px;
    font-family: var(--serif);
    font-size: 12.2px;
    line-height: 1.60;
    background: var(--preview-bg);
    color: var(--preview-text);
    border: 1px solid var(--border);
    border-radius: 8px;
    padding: 10px;
    white-space: pre-wrap;
    font-variant-numeric: tabular-nums;
  }
  .actions { display: flex; gap: 9px; flex-wrap: wrap; align-items: center; margin-top: 10px; }
  .toast { font-size: 12.5px; color: var(--ok); font-weight: 700; min-height: 18px; }
  .hint { font-size: 12px; color: var(--muted); margin-top: 7px; }

  @media (min-width: 600px) and (max-width: 900px) {
    body { padding: 11px; font-size: 14px; }
    .grid-3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .chip-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  @media (max-width: 480px) {
    body { padding: 8px; font-size: 13.5px; }
    .header { padding: 12px; }
    .header h1 { font-size: 1.14em; }
    .step-nav, .main-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tier-calc-box { grid-template-columns: 1fr; }
    .section { padding: 12px; }
    .grid-2, .grid-3, .chip-grid { grid-template-columns: 1fr; gap: 8px; }
    .chip-grid { max-height: 360px; }
    input[type="text"], input[type="number"], input[type="search"], select, textarea { font-size: 14px; padding: 9px 10px; }
    .btn { min-height: 38px; padding: 7px 11px; }
    .btn-primary { width: 100%; text-align: center; }
    .actions .btn { flex: 1 1 auto; }
  }
  @media (max-width: 390px) {
    body { padding: 7px; font-size: 13px; }
    .section-title { font-size: 1em; }
    .tab { padding: 4px 8px; font-size: 11.2px; }
  }
  @media (max-width: 480px) {
    .step-nav, .main-tabs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .tier-calc-box { grid-template-columns: 1fr; }
  }
</style>
</head>
<body>
<div class="wrap">
  <div class="header">
    <h1>☣️ 末日大世界 · 生存档案启动终端 <span class="badge">V1.0 四步向导</span> <span class="badge">双栏据点+全球高管</span> <span class="badge">触发式NSFW</span></h1>
    <p>按自然逻辑顺序完成开局：<strong>① 定时间地点 → ② 填核心身份与场景 → ③ 配能力/系统/命运并自动核算战力 → ④ 一键复制启动</strong>。主角默认免费赠送<strong>【记忆宫殿 ＋ 末日节奏全知】</strong>，无需勾选；留空项绝不硬塞旧例，未选词条零 Token 开销。</p>
    <div class="toolbar">
      <button class="btn" id="themeBtn" onclick="toggleTheme()">☀️ 切换纸质档案底</button>
      <button class="btn" onclick="clearAll()">🧹 清空档案与草稿</button>
      <span id="draftStatus" style="font-size:12px;color:var(--ok);font-weight:600;align-self:center;margin-left:auto;"></span>
    </div>
  </div>

  <div class="step-nav">
    <button class="step-btn active" onclick="jumpTo('sec1', this)">① 时空坐标<span>时间 · 地点 · 赠送标配</span></button>
    <button class="step-btn" onclick="jumpTo('sec2', this)">② 主角档案<span>6项核心 + 进阶抽屉</span></button>
    <button class="step-btn" onclick="jumpTo('sec3', this)">③ 金手指配置<span>能力 · 系统 · 命运 · 战力</span></button>
    <button class="step-btn" onclick="jumpTo('sec4', this)">④ 校验启动<span>配置体检 · 一键复制</span></button>
  </div>

  <div class="section" id="sec1">
    <div class="section-title">
      <span><span class="step-tag">STEP 1</span>时空坐标（何时？何地？｜重生默认自带全知记忆）</span>
      <small>爆发基准 D+0 = 2019.08.18（周日）｜P-0α 破土 = 2019.08.04</small>
    </div>
    <div style="background:var(--input-bg);border:1px solid rgba(216,162,74,0.42);border-left:3px solid var(--accent);border-radius:8px;padding:8.5px 12px;font-size:12.4px;color:var(--accent-hi);margin-bottom:10px;line-height:1.58;">
      🎁 <strong>大世界内置底色（自动生效，无需手选）：</strong>默认赠送<strong>【记忆宫殿 ＋ 末日节奏全知】</strong>（不占词条），全程采用<strong>全球高管写实博弈正剧</strong>与<strong>触发式写实 NSFW</strong>（日常零发情），严格实时推进不跳期；完整封存重生前历史与金融盘面，并精准洞悉 <code>2019.08.04</code> P-0α 破土 → <code>2019.08.18</code> 全球爆发（锁死 P-0β 纯体液传播）与灾后演变全节奏。
    </div>
    <div class="grid-2" style="margin-bottom:9px;">
      <label class="field">开局时间节点<em>以 2019.08.18 精确倒推/顺推</em>
        <select id="timeOffsetSelect" onchange="onTimePresetChange()">
          <option value="-1095">灾变前 3 年（2016.08.18 · 超长帝国布局）</option>
          <option value="-730">灾变前 2 年（2017.08.18 · 两年黄金筹备）</option>
          <option value="-365" selected>灾变前 1 年（2018.08.18 · 经典一年筹备）</option>
          <option value="-181">灾变前 6 个月（2019.02.18 · 半年极限冲刺）</option>
          <option value="-92">灾变前 3 个月（2019.05.18 · 百日倒计时）</option>
          <option value="-30">灾变前 30 天（2019.07.19 · 最后和平月）</option>
          <option value="-14">灾变前 14 天（2019.08.04 · P-0α 破土零号日）</option>
          <option value="-7">灾变前 7 天（2019.08.11 · 零号满周首爆）</option>
          <option value="-1">灾变前 24 小时（2019.08.17 · 暴风雨前夜）</option>
          <option value="0">灾变引爆日 D+0（2019.08.18 · 全球同步爆发）</option>
          <option value="30">灾变后 30 天（2019.09.17 · 断水断电断网）</option>
          <option value="90">灾变后 90 天（2019.11.16 · 迎初冬与五大势力割据）</option>
          <option value="custom">自定义偏移天数（下方细调）</option>
        </select>
      </label>
      <label class="field">开局地点<em>手填或点选全球地标</em>
        <input type="text" id="pLocation" placeholder="如：中国·成都 / 美国·西雅图 / 瑞士·苏黎世" oninput="onLocationChange()">
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">
          <button type="button" class="t-pill" onclick="pickRegion('美国·西雅图')">🇺🇸 美国</button>
          <button type="button" class="t-pill" onclick="pickRegion('中国·成都')">🇨🇳 中国</button>
          <button type="button" class="t-pill" onclick="pickRegion('中国香港·中环')">🇭🇰 香港</button>
          <button type="button" class="t-pill" onclick="pickRegion('新加坡')">🇸🇬 新加坡</button>
          <button type="button" class="t-pill" onclick="pickRegion('瑞士·苏黎世')">🇨🇭 瑞士</button>
          <button type="button" class="t-pill" onclick="pickRegion('日本·东京')">🇯🇵 日本</button>
          <button type="button" class="t-pill" onclick="pickRegion('阿联酋·迪拜')">🇦🇪 迪拜</button>
        </div>
      </label>
    </div>
    <div class="grid-2">
      <label class="field">精确偏移天数<em>负数=灾前，正数=灾后</em>
        <input type="number" id="customOffsetDays" value="-365" min="-3650" max="1825" oninput="onCustomDaysInput()">
      </label>
      <label class="field">具体时刻<em>可选</em>
        <input type="text" id="pTimeNote" placeholder="如：清晨 07:30（留空则由剧情自然定）" oninput="updatePreview()">
      </label>
    </div>
    <div id="eraPreviewCard" class="era-card"></div>
  </div>

  <div class="section" id="sec2">
    <div class="section-title">
      <span><span class="step-tag">STEP 2</span>主角身份与开场（你是谁？此刻身处何种开局？）</span>
      <small>只需填核心几项即可开玩，其余细节收在下方抽屉按需展开</small>
    </div>
    <div class="grid-3">
      <label class="field">姓名 / 代号
        <input type="text" id="pName" placeholder="输入主角姓名或代号" oninput="updatePreview()">
      </label>
      <label class="field">性别
        <input type="text" id="pGender" placeholder="男 / 女 / 自定义" oninput="updatePreview()">
      </label>
      <label class="field">年龄
        <input type="text" id="pAge" placeholder="如：25" oninput="updatePreview()">
      </label>
      <label class="field">国籍 / 合法居留身份<em>影响当地枪法与置产</em>
        <input type="text" id="pRaceNote" placeholder="如：本国公民 / 绿卡永居 / F1签证 / 工作签" oninput="updatePreview()">
      </label>
      <label class="field">当前身份 / 职业
        <input type="text" id="pJob" placeholder="如：外科医生 / 退伍特战 / 工程师 / 交易员 / 学生" oninput="updatePreview()">
      </label>
      <label class="field">初始资金与资产
        <input type="text" id="pWealth" placeholder="如：存款数额、房产载具、商业人脉或企业资产" oninput="updatePreview()">
        <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px;">
          <button type="button" class="t-pill" onclick="pickWealth('存款 $3万（普通工薪/白手起家）')">白手</button>
          <button type="button" class="t-pill" onclick="pickWealth('流动资金 $80万＋自有房产与代步车')">中产</button>
          <button type="button" class="t-pill" onclick="pickWealth('遗产/资金约 1亿RMB（含境内外账户与豪车）')">千万继承</button>
          <button type="button" class="t-pill" onclick="pickWealth('跨国控股财阀，可控资金 $3亿+ 与成熟法务团队')">跨国财阀</button>
        </div>
      </label>
    </div>
    <div class="grid-2" style="margin-top:10px;">
      <label class="field">开局场景<em>苏醒或首轮起手画面，可选</em>
        <textarea id="pScene" placeholder="描述首轮开场的具体画面与契机（如：清晨在公寓骤然重生；或爆发当日被困机场/高速…）" oninput="updatePreview()"></textarea>
      </label>
      <label class="field">人物背景<em>成长履历或前世经历，可选</em>
        <textarea id="pBg" placeholder="简述过往履历、海外/职场经历或前世末日见闻（留空则自然留白，绝不强塞旧例）" oninput="updatePreview()"></textarea>
      </label>
    </div>

    <details class="adv-drawer" id="advDrawer">
      <summary>
        <span>▸ 展开进阶人物档案（外貌 / 性格 / 家庭 / 感情 / 社交 / 技能 / 目标 / 预设据点 / 种族）</span>
        <span id="advCount" style="font-size:11.5px;color:var(--accent-hi);">已填 0 项（全可选）</span>
      </summary>
      <div class="adv-body">
        <div class="grid-3">
          <label class="field">外貌特征<input type="text" id="pLook" placeholder="身高体型、五官轮廓、气质" oninput="updatePreview()"></label>
          <label class="field">核心性格<input type="text" id="pPersonality" placeholder="如：冷静果决 / 审慎多疑 / 实用主义" oninput="updatePreview()"></label>
          <label class="field">已掌握技能<input type="text" id="pSkill" placeholder="如：射击格斗、急救、机械维修、外语" oninput="updatePreview()"></label>
          <label class="field">家庭与亲属<input type="text" id="pFamily" placeholder="直系亲属状况与所在地（或独身）" oninput="updatePreview()"></label>
          <label class="field">感情状态<input type="text" id="pLove" placeholder="单身 / 已有伴侣 / 开放关系" oninput="updatePreview()"></label>
          <label class="field">社交与人脉<input type="text" id="pSocial" placeholder="挚友、业内人脉、下属或独狼" oninput="updatePreview()"></label>
          <label class="field">核心目标与追求<input type="text" id="pGoal" placeholder="如：建离网堡垒、护亲友、研解药、废土称霸" oninput="updatePreview()"></label>
          <label class="field">预设据点内务与周边选址<em>填后首轮双栏锁定</em><input type="text" id="pBaseLock" placeholder="可选：具体岛屿/庄园/掩体及周边区域" oninput="updatePreview()"></label>
          <label class="field">种族<em>默认人类</em><input type="text" id="pRace" value="人类" placeholder="人类" oninput="updatePreview()"></label>
        </div>
      </div>
    </details>
  </div>

  <div class="section" id="sec3">
    <div class="section-title">
      <span><span class="step-tag">STEP 3</span>金手指、跨界命运与战力段位核算（全可选 · 未选 0 Token）</span>
      <small id="loadoutTotal">已选：0 能力 · 0 系统 · 0 命运</small>
    </div>

    <div class="preset-bar">
      <span>自由搭配（无固定流派限制，全部按需自由组合）：</span>
      <button class="btn btn-sm" onclick="clearLoadoutOnly()">🧹 清空已选金手指</button>
      <button class="btn btn-sm" onclick="randomFullBuild()">🎲 盲盒随机一套</button>
    </div>

    <div class="selected-bar" id="globalSelectedBar"></div>

    <div class="tier-calc-box">
      <div class="tier-calc-info">
        <div>⚔️ <strong>当前开局战力：<span id="computedTierText">E · 凡人级</span></strong></div>
        <div class="tier-calc-sub" id="computedTierReason">未选择超凡能力/命运，默认以真实凡人 E 级起步（E→D→C→B→A→S→SS→SSS→UR）。</div>
      </div>
      <label class="field">战力段位模式<em>默认自动匹配</em>
        <select id="tierMode" onchange="updatePreview()">
          <option value="auto" selected>🤖 智能按已选能力/命运核算起步段位</option>
          <option value="E · 凡人级">手动锁定：E · 凡人级</option>
          <option value="D · 精锐级">手动锁定：D · 精锐级</option>
          <option value="C · 极限/初阶超凡">手动锁定：C · 极限/初阶超凡</option>
          <option value="B · 强超凡">手动锁定：B · 强超凡</option>
          <option value="A · 战区压制级">手动锁定：A · 战区压制级</option>
          <option value="S · 城市级">手动锁定：S · 城市级</option>
          <option value="SS · 战略级">手动锁定：SS · 战略级</option>
          <option value="SSS · 灭世/穹顶级">手动锁定：SSS · 灭世/穹顶级</option>
          <option value="UR · 神域终极">手动锁定：UR · 神域终极（直接满级）</option>
        </select>
      </label>
    </div>

    <div class="main-tabs" id="loadoutMainTabs">
      <button class="main-tab active" onclick="setMainTab('powers', this)">⚡ 能力与天赋<small>36 项 · 4 分类</small></button>
      <button class="main-tab" onclick="setMainTab('systems', this)">🖥️ 外挂系统<small>12 项 · 经营/进化</small></button>
      <button class="main-tab" onclick="setMainTab('fates', this)">✦ 跨界命运<small>61 项 · 7 宇宙全系</small></button>
      <button class="main-tab" onclick="setMainTab('custom', this)">✍️ 自定义补充<small>手写词条/规则</small></button>
    </div>

    <div class="pane active" id="pane-powers">
      <div class="tabs" id="powerTabs">
        <button class="tab active" onclick="setPowerTab('all', this)">🌐 全部（36）</button>
        <button class="tab" onclick="setPowerTab('survive', this)">📦 空间与生存（10）</button>
        <button class="tab" onclick="setPowerTab('combat', this)">🎯 实战与战术（10）</button>
        <button class="tab" onclick="setPowerTab('mind', this)">♟️ 统御与智谋（8）</button>
        <button class="tab" onclick="setPowerTab('charm', this)">🌹 魅力与羁绊（8）</button>
        <button class="btn btn-sm" style="margin-left:auto;" onclick="randomPowersOnly()">🎲 随机抽3项</button>
      </div>
      <div class="filter-row">
        <input type="search" id="powerSearch" placeholder="🔍 搜索能力/天赋（如：储物、狙击、外科、商业、魅力…）" oninput="renderAbilities()">
        <div class="tier-pills" id="powerTierPills">
          <button class="t-pill active" onclick="setPowerTier('ALL', this)">全段位</button>
          <button class="t-pill" onclick="setPowerTier('SSS', this)">SSS</button>
          <button class="t-pill" onclick="setPowerTier('SS', this)">SS</button>
          <button class="t-pill" onclick="setPowerTier('S', this)">S</button>
          <button class="t-pill" onclick="setPowerTier('A', this)">A</button>
          <button class="t-pill" onclick="setPowerTier('B', this)">B</button>
          <button class="t-pill" onclick="setPowerTier('C', this)">C</button>
        </div>
      </div>
      <div class="chip-grid" id="powerGrid"></div>
    </div>

    <div class="pane" id="pane-systems">
      <div class="filter-row">
        <span style="font-size:12px;color:var(--muted);">可单选、多选或不选（所有周期系统均须玩家主动触发，绝不擅自代抽）</span>
        <button class="btn btn-sm" style="margin-left:auto;" onclick="randomSysOnly()">🎲 随机抽1项系统</button>
      </div>
      <div class="chip-grid" id="sysGrid"></div>
    </div>

    <div class="pane" id="pane-fates">
      <div class="tabs" id="fateTabs">
        <button class="tab active" onclick="setFateTab('all', this)">🌐 全部（61）</button>
        <button class="tab" onclick="setFateTab('marvel', this)">🛡️ 漫威（10）</button>
        <button class="tab" onclick="setFateTab('db', this)">🐉 龙珠（7）</button>
        <button class="tab" onclick="setFateTab('dc', this)">⚡ DC（8）</button>
        <button class="tab" onclick="setFateTab('scifi', this)">🧬 科幻生化（12）</button>
        <button class="tab" onclick="setFateTab('anime', this)">🌀 日漫高燃（10）</button>
        <button class="tab" onclick="setFateTab('tactical', this)">⚔️ 特工武道（7）</button>
        <button class="tab" onclick="setFateTab('cosmic', this)">🌌 时空法则（7）</button>
      </div>
      <div class="filter-row">
        <input type="search" id="fateSearch" placeholder="🔍 搜索命运/作品（如：赛亚人、斯安威斯坦、黑光、写轮眼、战锤…）" oninput="renderFates()">
        <div class="tier-pills" id="fateTierPills">
          <button class="t-pill active" onclick="setFateTier('ALL', this)">全上限</button>
          <button class="t-pill" onclick="setFateTier('UR', this)">UR</button>
          <button class="t-pill" onclick="setFateTier('SSS', this)">SSS</button>
          <button class="t-pill" onclick="setFateTier('SS', this)">SS</button>
          <button class="t-pill" onclick="setFateTier('S', this)">S</button>
          <button class="t-pill" onclick="setFateTier('A', this)">A</button>
          <button class="t-pill" onclick="setFateTier('B', this)">B</button>
        </div>
        <button class="btn btn-sm" id="fateLimitBtn" onclick="toggleFateLimit()">上限：3项（切无上限）</button>
        <button class="btn btn-sm" onclick="randomizeFate(true)">🎲 按当前抽3项</button>
      </div>
      <div class="chip-grid" id="fateGrid"></div>
    </div>

    <div class="pane" id="pane-custom">
      <div class="grid-2">
        <label class="field">自定义能力 / 天赋 / 系统规则（可选）
          <textarea id="customSys" style="min-height:92px;" placeholder="如需自填其他金手指、特殊物品或微调系统规则，直接在此输入" oninput="updatePreview()"></textarea>
        </label>
        <label class="field">自定义命运 / 指定满级或特殊起步说明（可选）
          <textarea id="customFate" style="min-height:92px;" placeholder="例如：指定某项命运直接 S / UR 满级开局，或补充其他作品的专属能力" oninput="updatePreview()"></textarea>
        </label>
      </div>
    </div>
  </div>

  <div class="section" id="sec4">
    <div class="section-title">
      <span><span class="step-tag">STEP 4</span>开局配置体检与复制启动</span>
      <small>复制后粘贴到酒馆底部输入框发送即可开始第 1 轮</small>
    </div>
    <div class="summary-strip" id="summaryStrip"></div>
    <textarea id="preview" class="preview-box" readonly></textarea>
    <div class="actions">
      <button class="btn btn-primary" onclick="copyDossier()">📋 复制【末日大世界·生存档案】</button>
      <button class="btn" onclick="selectPreview()">🔍 全选文本（备用）</button>
      <span id="toast" class="toast"></span>
    </div>
    <div class="hint">💡 本终端已内置 0 楼发送熔断，粘贴发送后 0 楼代码不会占用后续上下文 Token，未选词条零消耗。</div>
  </div>
</div>

<script>
const D0_UTC = Date.UTC(2019, 7, 18);
const WEEKDAYS = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

const TIER_ORDER = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'UR'];
const TIER_LABELS = {
  E: 'E · 凡人级', D: 'D · 精锐级', C: 'C · 极限/初阶超凡', B: 'B · 强超凡',
  A: 'A · 战区压制级', S: 'S · 城市级', SS: 'SS · 战略级', SSS: 'SSS · 灭世/穹顶级', UR: 'UR · 神域终极'
};

function computeTimelineInfo(offsetDays) {
  const d = new Date(D0_UTC + offsetDays * 86400000);
  const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  const wd = WEEKDAYS[d.getUTCDay()];
  const dateStr = `${y}年${m}月${day}日（${wd}）`;
  let relLabel = offsetDays < 0 ? `灾变开始前 ${-offsetDays} 天（D${offsetDays}）` : (offsetDays === 0 ? '灾变爆发日（D+0）' : `灾变爆发后第 ${offsetDays} 天（D+${offsetDays}）`);

  let phase = '', worldState = '', macroData = '', virusStatus = '';
  if (offsetDays <= -731) {
    phase = '超长周期和平筹备期（2016~2017中）';
    worldState = '全球化高峰与现代社会100%正常运转，跨国出行、地产购置、银行开户与国际航运畅通无阻。';
    macroData = '2016下~2017上半年：英国脱欧余波与美国大选周期、美股慢牛启航、比特币处于数百至两千余美元早期起涨带、大宗商品温和复苏；移动支付与民用无人机普及。';
    virusStatus = 'P-0α 仍深埋高纬度永久冻土，全球无任何异常疫情（世界消息严禁剧透）。';
  } else if (offsetDays <= -366) {
    phase = '两年黄金和平筹备期（2017中~2018中）';
    worldState = '现代社会100%正常运转，商业供应链完整，跨国办理海外身份与大宗民用采购毫无阻碍。';
    macroData = '2017下~2018上半年：科技股（FAANG）领涨、2017年底比特币冲高近$20,000后于2018上半年深度回撤、国际原油逐步走高至$70+区间、中美贸易摩擦于2018年中初现端倪。';
    virusStatus = 'P-0α 仍深埋高纬度永久冻土，全球无任何异常疫情（世界消息严禁剧透）。';
  } else if (offsetDays <= -182) {
    phase = '一年经典筹备期（2018年Q3~2019年初）';
    worldState = '现代社会100%正常运转，全球航空、金融、工程基建与商业物流高度发达；距离爆发尚有半年至一年，足够完成资本积累、海外身份与顶级离网据点建设。';
    macroData = '2018年8月~2019年2月真实宏观背景：中美贸易摩擦升温；2018年10~12月美股剧烈回调（纳斯达克回撤逾20%）、WTI原油从$76暴跌至$42、比特币从$6,500腰斩至$3,200附近；2019年1月起美联储释放转鸽信号，全球风险资产开启暴力反弹窗口。';
    virusStatus = 'P-0α 尚未破土，社会完全和平（世界消息严禁剧透任何疫情）。';
  } else if (offsetDays <= -93) {
    phase = '半年冲刺筹备期（2019年Q1~Q2）';
    worldState = '现代社会100%正常运转，但工期已明显收紧：大型地下工程须三班倒赶工或直接购置现成坚固物业/岛屿/仓库改装。';
    macroData = '2019年2月~5月真实宏观背景：美股强劲V型修复逼近历史新高、比特币从$3,400启动强势拉升、黄金于$1,280~$1,340区间蓄势；2019年5月贸易摩擦再度引爆全球股市与汇率短线急震；SpaceX商业拼车、消费级无人机与初期5G已落地。';
    virusStatus = 'P-0α 尚未破土，社会完全和平（世界消息严禁剧透任何疫情）。';
  } else if (offsetDays <= -15) {
    phase = '百日/月余极限倒计时（2019年5月下旬~8月3日）';
    worldState = '表面100%正常，处于北半球盛夏暑期旅游与国际航班最高峰；离冻土破土只剩数日至数十天，须火速完成资金变现、现货扫货、据点封口与核心亲友通知规划。';
    macroData = '2019年5月下旬~8月初真实宏观背景：比特币6月冲破$13,800后高位宽幅震荡、现货黄金突破$1,400直奔$1,500、美联储7月底启动近十年来首次降息、美债收益率逼近倒挂、8月初全球股汇油波动加剧。';
    virusStatus = 'P-0α 尚在破土前夕，外界零察觉（D-15前世界消息严禁剧透）。';
  } else if (offsetDays <= -8) {
    phase = 'P-0α 破土与跨洲暗度陈仓期（2019.08.04~08.10｜D-14~D-8）';
    worldState = '极地冻土钻探已于2019年8月4日触发零号泄露；第1代与第2代无症状携带者正乘暑期高峰航班流向全球一级航空枢纽，但因7天零症状，海关、媒体与社会仍一片平静。';
    macroData = '2019年8月上中旬：金融市场仅受常规降息与贸易新闻波动，尚未对疫情定价；此阶段是先知玩家全员断联入堡、启动7天静默过筛、彻底避开P-0α空气播撒潮的终极卡点！';
    virusStatus = '原始株 P-0α（7天无症状＋密闭舱室飞沫传播）正在国际航线与枢纽悄然播撒。';
  } else if (offsetDays <= -1) {
    phase = '零号撞线首爆与临界蓄压期（2019.08.11~08.17｜D-7~D-1）';
    worldState = '2019年8月11日起最早染毒者满7天率先在极地与西雅图暴毙尸变；至8月14~17日，纽约/伦敦/东京等多座枢纽都市接连冒烟、急诊封锁、咬人视频突破限流，商超爆发第一波抢购潮、股市剧震。';
    macroData = '航旅与股市剧烈下挫、银行大额提现开始紧张、高速出城车流骤增；全球都市已潜伏数百万无症状携带者，封城停航彻底为时已晚。';
    virusStatus = 'P-0α 播撒尾声，首批感染者已尸变并转为纯体液传播的终末株 P-0β。';
  } else if (offsetDays === 0) {
    phase = '全球同步大引爆日（2019.08.18｜D+0）';
    worldState = '全球各大洲数百万无症状携带者在48~72小时窗口内集中满7天潜伏期同步尸变，医院、地铁、机场与商业区接连失守，警笛与混乱席卷都市。';
    macroData = '金融市场即将无限期停盘，电子货币与纸币信用迅速崩塌；食物、洁净水、药品、燃油、武器与坚固掩体成为唯一硬通货。';
    virusStatus = '病毒不可逆突变锁死为终末株 P-0β：空气传播彻底终结（户外呼吸100%安全），此后仅限抓咬与污染体液入血（潜伏1~12h，最晚48h）。';
  } else if (offsetDays <= 30) {
    phase = '黄金溃败与基础设施断绝期（D+1 ~ D+30）';
    worldState = '大都市彻底沦陷，高速沦为死车坟场；超市加油站已被洗劫，无人维护的火电电网、自来水、燃气与民用基站陆续断绝，残存军政安全区收缩宵禁。';
    macroData = '货币彻底作废，进入以物易物求生期；普通感染体（E）主导尸潮，疾行体（E+~D-）与胀尸（D）开始现身。';
    virusStatus = 'P-0β 纯体液/抓咬传播（无空气传染）；收容人员须脱衣查伤＋48小时隔离过筛。';
  } else {
    phase = '废土物资荒、入冬洗牌与五大势力割据期（D+31 以后）';
    worldState = '鲜食腐败、抗生素与燃油极度稀缺，2019年深秋与严冬正加速淘汰简陋营地；残存军政安全区、财阀科研方舟、武装掠夺者、跨区黑市商队与自治农庄/教团形成废土新格局。';
    macroData = '工业母机、自产弹药、封闭农业、能源燃料与可靠净水决定生死与霸权；畸行体（D+~C-）已成常态，大死城深处偶现暴君级巨兽（C+~B-）。';
    virusStatus = 'P-0β 纯体液/抓咬传播（无空气传染）；48小时隔离检疫为各安全据点铁律。';
  }
  return { offsetDays, dateStr, relLabel, phase, worldState, macroData, virusStatus };
}

const POWERS = [
  { id: 'storage', cat: 'survive', catLabel: '空间生存', rank: 'SSS', tier: 't-sss', combatFloor: 'E', name: '无限储物空间', tag: '空间收纳·时间静止', desc: '容量与负重均无上限的随身异空间，分区分类收纳与意念精准取放，内部时间绝对静止保鲜（油料药品永不过期）；仅收纳已有物，不凭空造物。' },
  { id: 'farm_space', cat: 'survive', catLabel: '空间生存', rank: 'SS', tier: 't-ss', combatFloor: 'E', name: '随身生态空间农场', tag: '封闭农牧·生态自给', desc: '独立恒温黑土与水培随身农庄（初始数十亩，随实力扩张），自带洁净活水与适度生长加速，实现粮蔬、药材与畜禽绝对闭环自给。' },
  { id: 'multiplier', cat: 'survive', catLabel: '空间生存', rank: 'SS', tier: 't-ss', combatFloor: 'E', name: '百倍物资增幅', tag: '后勤神技·每日限次', desc: '每日限 1 次，可将指定份数的已有常规基础物资（粮水/油料/常备药/建材与常规弹药）触发高倍复制返还；不可复制超凡品，高精密设备倍率递减。' },
  { id: 'anchor_tp', cat: 'survive', catLabel: '空间生存', rank: 'SS', tier: 't-ss', combatFloor: 'D', name: '空间折跃信标', tag: '战略机动·据点往返', desc: '可在亲自抵达的安全地点铭刻最多 3 枚隐形空间信标，每日限 2 次携随身物瞬间折跃往返，赋予绝境脱身与跨洲巡查据点的战略机动权。' },
  { id: 'clean_core', cat: 'survive', catLabel: '空间生存', rank: 'SS', tier: 't-ss', combatFloor: 'E', name: '微型清洁能源炉', tag: '离网供能·基地心脏', desc: '随身或可接入据点微电网的高密度清洁能源核心，无辐射零噪音；初期支持单屋/单车供电供暖，配合变流设备可逐步扩容为整座堡垒的离网心脏。' },
  { id: 'immunity', cat: 'survive', catLabel: '空间生存', rank: 'S', tier: 't-s', combatFloor: 'D', name: '病毒绝缘与强化自愈', tag: '生存体质·绝对抗毒', desc: '彻底免疫 P-0 病毒与常规烈性病原，外伤愈合大幅提速、耐寒抗疲劳（仍非不死之身，须防致命重创，血液具极高科研价值须严防泄密）。' },
  { id: 'tac_sense', cat: 'survive', catLabel: '空间生存', rank: 'S', tier: 't-s', combatFloor: 'D', name: '战术全景感知网', tag: '三维雷达·潜伏检疫', desc: '主动展开三维热源、地形、活体/感染体分布扫描（半径随段位从 500 米扩至数公里），近距凝视还能识破 P-0 潜伏期、隐藏外伤与设备暗病（高频耗神）。' },
  { id: 'mobile_base', cat: 'survive', catLabel: '空间生存', rank: 'SS', tier: 't-ss', combatFloor: 'E', name: '移动堡垒·载具空间核心', tag: '成长方舟·水电自循环', desc: '可将一台现役重型越野车、房车或游艇绑定为专属移动堡垒，随真实材料投入逐步强化防弹装甲、静谧隔音、净水供电与内部扩容，打造行走的安全屋。' },
  { id: 'scavenger', cat: 'survive', catLabel: '空间生存', rank: 'B', tier: 't-b', combatFloor: 'E', name: '末世拾荒与寻宝直觉', tag: '废土搜刮·盲区鉴宝', desc: '极度敏锐的废墟搜刮嗅觉，总能察觉他人遗漏的夹层、暗格、高纯药品与稀缺工业零件，并直观评估二手物资的残余寿命与真实价值。' },
  { id: 'env_adapt', cat: 'survive', catLabel: '空间生存', rank: 'C', tier: 't-c', combatFloor: 'E', name: '极端环境绝对适应', tag: '耐寒抗暑·暗视求生', desc: '极强耐寒、耐酷暑、低氧耐受与昏暗夜视能力，在零下严冬、断暖暗道与恶劣气象下仍能保持稳定体温与清晰视野。' },
  { id: 'bullet_time', cat: 'combat', catLabel: '实战战术', rank: 'S', tier: 't-s', combatFloor: 'C', name: '子弹时间·神经超频', tag: '极限反应·感官减速', desc: '危急瞬间将神经反射推至极限，外界高速扑咬与弹道在眼中显著放缓，获得惊人的闪避与精准点射窗口（持续数秒，事后伴随短暂脑力疲惫）。' },
  { id: 'weapon_master', cat: 'combat', catLabel: '实战战术', rank: 'A', tier: 't-a', combatFloor: 'D', name: '全武器大师', tag: '冷热通吃·上手即精', desc: '无论冷兵器、手枪、步枪、霰弹、狙击枪还是重机枪，一经上手即可瞬间掌握重心、后坐与换弹节奏，直接发挥 80% 以上实战性能。' },
  { id: 'pain_block', cat: 'combat', catLabel: '实战战术', rank: 'A', tier: 't-a', combatFloor: 'D', name: '冷血杀意与痛觉遮蔽', tag: '高压零慌·带伤死战', desc: '陷入绝境与血战时心率反而趋于冰冷稳定，并可主动屏蔽非致命伤带来的剧痛干扰以维持动作精准度（注：伤势失血仍真实存在，战后须立即救治）。' },
  { id: 'blueprint', cat: 'combat', catLabel: '实战战术', rank: 'A', tier: 't-a', combatFloor: 'E', name: '机械拆解与工业蓝图', tag: '军工改装·据点维保', desc: '触碰或拆解枪械、载具、微电网、净水与重工机械即可完全洞悉原理并存入蓝图库，大幅提升武器魔改、装甲焊接与灾后复产效率。' },
  { id: 'iron_body', cat: 'combat', catLabel: '实战战术', rank: 'B', tier: 't-b', combatFloor: 'D', name: '钢铁筋骨与怪力', tag: '高密度体魄·近战压制', desc: '骨骼肌肉密度远超常人，具备数倍于普通成人的爆发力与抗击打能力，负重行军持久力惊人，近战挥击冷兵器即可轻易粉碎普通感染体颅骨。' },
  { id: 'sixth_sense', cat: 'combat', catLabel: '实战战术', rank: 'B', tier: 't-b', combatFloor: 'D', name: '危机第六感', tag: '恶意预警·反伏击直觉', desc: '对瞄准自身的杀意、暗处尸群、陷阱与致命危机产生强烈的生理警觉，大幅降低被狙击、埋伏或背后偷袭的概率。' },
  { id: 'field_medic', cat: 'combat', catLabel: '实战战术', rank: 'B', tier: 't-b', combatFloor: 'E', name: '战地外科与急救大师', tag: '创伤清创·绝境救命', desc: '在断电与简陋器材下仍能沉着完成止血、取弹、清创缝合、抗感染用药与骨折复位，显著提高小队重伤存活率与据点医疗水准。' },
  { id: 'marksman', cat: 'combat', catLabel: '实战战术', rank: 'B', tier: 't-b', combatFloor: 'D', name: '神射专精与微声猎杀', tag: '精准爆头·静音控场', desc: '对弹道下坠、风偏与移动目标提前量具本能把控，精通消音枪械与复合弓弩的中远距静音爆头，最大程度避免声噪引来大尸潮。' },
  { id: 'vehicle_pro', cat: 'combat', catLabel: '实战战术', rank: 'C', tier: 't-c', combatFloor: 'E', name: '全载具驾驶精通', tag: '陆海空通驾·极限突围', desc: '熟练驾驭重型越野车、改装装甲卡车、重工挖掘机、快艇游艇乃至轻型旋翼/固定翼飞机，废墟死车阵与冰雪烂路脱困能力拉满。' },
  { id: 'stealth_lock', cat: 'combat', catLabel: '实战战术', rank: 'C', tier: 't-c', combatFloor: 'E', name: '匿踪潜行与开锁专家', tag: '无声渗透·破门破锁', desc: '走路极轻、善借阴影与盲区避开巡逻与尸群听觉，同时精通物理锁具、保险柜机械密码与基础陷阱拆除，城市潜入搜刮如鱼得水。' },
  { id: 'super_luck', cat: 'mind', catLabel: '统御智谋', rank: 'S', tier: 't-s', combatFloor: 'E', name: '超级幸运·强运眷顾', tag: '概率倾斜·绝处逢生', desc: '命运权重隐约向你倾斜，显著抬升打卡、废墟搜刮、黑市淘货与危局事件的高档概率（不保底、不违背绝对实力碾压），敌手更易出现微小失误。' },
  { id: 'map_master', cat: 'mind', catLabel: '统御智谋', rank: 'S', tier: 't-s', combatFloor: 'E', name: '立体活地图与路径推演', tag: '全域测绘·绝不迷路', desc: '凡亲身踏足或阅览过图纸的区域自动在脑海建构高精度三维地形图，标记暗道、水源、承重结构与最优撤离路线。' },
  { id: 'biz_sense', cat: 'mind', catLabel: '统御智谋', rank: 'A', tier: 't-a', combatFloor: 'E', name: '商业嗅觉与资本操盘', tag: '灾前敛财·灾后通商', desc: '对金融盘面、大宗商品周期、离岸合规与废土硬通货供需有顶级直觉，无论是灾前滚雪球攒家底还是灾后掌控黑市商队均游刃有余。' },
  { id: 'leader_aura', cat: 'mind', catLabel: '统御智谋', rank: 'A', tier: 't-a', combatFloor: 'E', name: '领袖气场与铁腕威压', tag: '凝聚人心·震慑宵小', desc: '天生具备令人信服的上位者定力，招募精锐骨干成功率更高、据点团队士气不易崩盘，关键时刻仅凭气势即可压制内讧与暴徒挑衅。' },
  { id: 'iron_will', cat: 'mind', catLabel: '统御智谋', rank: 'A', tier: 't-a', combatFloor: 'E', name: '钢铁意志·心智壁垒', tag: '抗恐慌洗脑·绝不崩溃', desc: '精神防线宛如堡垒，免疫长期封闭据点幽闭焦虑、血腥创伤（PTSD）、酷刑逼供与各类精神暗示或心理操纵。' },
  { id: 'negotiator', cat: 'mind', catLabel: '统御智谋', rank: 'B', tier: 't-b', combatFloor: 'E', name: '交涉大师与微表情侧写', tag: '识破谎言·话术博弈', desc: '从对方呼吸、眼神与措辞缝隙瞬间识破隐瞒与算计，擅长商业压价、利益捆绑、危机缓兵与在多方势力间纵横捭阖。' },
  { id: 'polyglot', cat: 'mind', catLabel: '统御智谋', rank: 'C', tier: 't-c', combatFloor: 'E', name: '全球语言通晓', tag: '跨国无碍·无线电译码', desc: '流畅听说读写全球主要语种及专业行业术语，跨国置产、招募外籍退伍兵或截听异国无线电频道零障碍。' },
  { id: 'master_chef', cat: 'mind', catLabel: '统御智谋', rank: 'C', tier: 't-c', combatFloor: 'E', name: '顶级厨艺与营养调配', tag: '凝聚士气·极致补给', desc: '即便用罐头、干粮与有限食材也能烹制出惊艳热食，大幅抚慰乱世紧绷神经、稳固团队凝聚力并高效提升日常营养吸收。' },
  { id: 'peerless_look', cat: 'charm', catLabel: '魅力羁绊', rank: 'S', tier: 't-charm', combatFloor: 'E', name: '绝世容颜与致命气场', tag: '颜值巅峰·初见惊艳', desc: '超越常人的骨相、体态与深邃气质，无论身处精英酒会还是末日废土皆自带焦点光环，天然大幅提升异性初见好感与社交宽容度。' },
  { id: 'endless_stamina', cat: 'charm', catLabel: '魅力羁绊', rank: 'S', tier: 't-charm', combatFloor: 'D', name: '无尽精力·永动续航', tag: '体能锁满·昼夜不疲', desc: '惊人的精力恢复与持久力，无论高强度连续战斗、通宵统筹跨国基建还是长期极限抗压都能保持稳定巅峰状态、不易透支。' },
  { id: 'harmony_aura', cat: 'charm', catLabel: '魅力羁绊', rank: 'S', tier: 't-charm', combatFloor: 'E', name: '和睦凝聚光环', tag: '多伴侣协调·零内耗', desc: '极其高明的情感平衡魅力与情绪价值，有效消弭核心伴侣之间的猜忌、吃醋与暗中倾轧，让多方亲密关系在末世乱局中彼此扶持。' },
  { id: 'pheromone', cat: 'charm', catLabel: '魅力羁绊', rank: 'A', tier: 't-charm', combatFloor: 'E', name: '顶级人格魅力与社交破冰', tag: '从容气场·信任加速', desc: '举手投足与声线自带温和沉稳的亲和力，在双方建立信任后的近距离独处中自然拉近心理距离（严守正剧写实底线，不破坏日常职业分寸）。' },
  { id: 'dominance', cat: 'charm', catLabel: '魅力羁绊', rank: 'A', tier: 't-charm', combatFloor: 'E', name: '危机定力与领袖威仪', tag: '绝对安全感·临危掌控', desc: '兼具安全感与果断决断力的强者气场，在高压谈判与末日危局中更容易赢得追随者的深度信赖与服从（严守写实人物逻辑，绝不无故倒贴）。' },
  { id: 'intimate_master', cat: 'charm', catLabel: '魅力羁绊', rank: 'A', tier: 't-charm', combatFloor: 'E', name: '极致共鸣与伴侣默契', tag: '细腻感知·深度羁绊', desc: '对情绪细节与伴侣感受具敏锐感知力，仅在情感水到渠成或主动触发的亲密互动中显著提升默契与体验，增进伴侣羁绊。' },
  { id: 'empathy_read', cat: 'charm', catLabel: '魅力羁绊', rank: 'B', tier: 't-charm', combatFloor: 'E', name: '深层共情与心防洞察', tag: '直击软肋·信任倍增', desc: '轻易看穿他人强撑外表下的孤独、恐惧与隐秘渴望，总能在最恰当的时机说出直抵心底的话语，令关系与信任双轨稳健跃升。' },
  { id: 'sculpted_body', cat: 'charm', catLabel: '魅力羁绊', rank: 'B', tier: 't-charm', combatFloor: 'E', name: '黄金体魄与仪态美学', tag: '线条美学·抗蚀仪态', desc: '近乎雕塑般的黄金比例身材与流畅体态，无视长途奔波与废土风霜侵蚀，在任何正式场合与亲密相处中都极具辨识度。' }
];

const SYSTEMS = [
  { id: 'checkin', rank: 'SS', tier: 't-ss', name: '每日打卡系统', tag: '每日盲盒·主动触发', desc: '每个自然日可主动打卡 1 次（未主动绝不自动发奖）。奖池：普通 60%、精良 25%、稀有 10%、传说 4%、奇迹 1%；涵盖物资、军规装备、黑科技、图纸或跨界道具。不补签、不累计、不刷奖。' },
  { id: 'shop', rank: 'SS', tier: 't-ss', name: '万界末日商城', tag: '积分兑换·分级货架', desc: '可将黄金、稀缺能源、古董或高危感染体战利品回收折算积分，随生存天数与据点规模解锁分级货架，兑换粮药、特种装备、工业母机与黑科技蓝图。' },
  { id: 'ra2', rank: 'SSS', tier: 't-sss', name: '红警基地建造系统', tag: '模块基建·防御展开', desc: '消耗真实原材料、能源与建造耗时，将模块化蓝图一键展开为防爆工事、电站、净水厂、雷达塔与自动哨戒防线（严格受占地、电力负荷与维修补给制约）。' },
  { id: 'affix', rank: 'SSS', tier: 't-sss', name: '万物词条改造系统', tag: '词条赋能·装备进化', desc: '洞察物品、载具、建筑与装备的属性词条，消耗资源点强化或附加功能词条（如【防弹加固】【静音降噪】【极寒恒温】【永固耐久】），高阶改写消耗递增。' },
  { id: 'techtree', rank: 'SS', tier: 't-ss', name: '全能科研科技树', tag: '科研加速·解药军工', desc: '将现实实验室、专业学者与样本数据接入科技树，直观量化并大幅加速 P-0 疫苗血清、特种合金、离网新能源、弹药复产与生态育种的技术突破。' },
  { id: 'rebate', rank: 'SS', tier: 't-ss', name: '战略消费与囤货返利系统', tag: '资本裂变·物资返还', desc: '灾前大宗合规囤货、基建投资或灾后建立贸易网络时触发阶段性资金/同品物资返利，大幅加速帝国级堡垒与战略储备成型（高阶返利有周期上限）。' },
  { id: 'merc_sys', rank: 'SS', tier: 't-ss', name: '忠诚精英雇佣系统', tag: '人才召唤·绝对可靠', desc: '消耗积分/高额真实薪资与粮宿配额，定向召募具备专业背景与绝对忠诚度的特战安保、军医、电力工程师或农艺专家（每名人员均须真实衣食住行供养）。' },
  { id: 'ai_core', rank: 'SS', tier: 't-ss', name: '离线战术 AI 中枢', tag: '随身超算·全自动安防', desc: '寄宿于终端或意识层的独立离线智能副脑，断网后依旧满速运转，协助管理金融模型、据点能源账本、监控预警、无人机编队与多线情报汇总。' },
  { id: 'hunter', rank: 'S', tier: 't-s', name: '猎杀提取进化系统', tag: '以战养战·段位跃升', desc: '击败高危感染体与敌对强者可提取进化精华与实战点，持续夯实自身体魄、抗性与战力段位（E → UR 清晰量化成长曲线）。' },
  { id: 'lord', rank: 'S', tier: 't-s', name: '庇护所领主统筹系统', tag: '势力经营·领地光环', desc: '绑定主据点后激活领地面板，随人口、粮储与防线等级解锁实用光环（增产、抗寒、医疗效率提升，以及内鬼、异心与潜伏感染风向预警）。' },
  { id: 'proficiency', rank: 'A', tier: 't-a', name: '技能熟练度面板', tag: '天道酬勤·绝不退步', desc: '将格斗、射击、外科、机械、驾驶、外语等一切技能量化为熟练度进度条，一分训练一分收获，彻底消除瓶颈与长期生疏退化。' },
  { id: 'achievement', rank: 'S', tier: 't-s', name: '末日里程碑成就系统', tag: '节点解锁·永久奖赏', desc: '达成关键生存里程碑（如建成离网据点、安全度过爆发周、首杀高阶变异体、安全过冬、研发血清）时解锁对应稀缺奖励与永久被动增益。' }
];

const FATES = [
  // ===== 🛡️ 漫威宇宙（10项 · 全系工程/法则/文明树）=====
  { id: 'stark', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '斯塔克·漫威尖端工程智慧', range: '科技总纲 C → 上限 SSS', intro: '托尼·斯塔克巅峰科研与工程大脑（漫威科技树总纲），远不止方舟与战甲，可随工业条件持续衍化漫威全系尖端科技。', effect: 'C~B 级：手搓初代冷核聚变方舟炉、高阶 AI（贾维斯）、外骨骼与昆式垂直起降空天战机；A~S 级：全防爆飞行战甲、空天母舰隐身与反重力推进、新元素合成、钢铁军团与轨道防御卫星网（伊迪丝）；SS~SSS 级：纳米重构战甲、能量护盾及跨界解析皮姆粒子/振金工程（严格受稀缺矿产、精密机床与研发周期制约）。' },
  { id: 'magneto', univ: 'marvel', univLabel: '漫威', startRank: 'D', cap: 'UR', tier: 't-ur', name: '欧米茄电磁权能（四大基本力·电磁篇）', range: '起步 D → 上限 UR', intro: '执掌宇宙四大基本力之电磁相互作用的欧米茄权能，从操弄金属一路通往电子云与分子键级微观主宰。', effect: 'D~C 级：金属精控、监控屏蔽与电磁感应；B~A 级：偏转弹幕、EMP 电子压制、轨道加速投射与废墟速构工事；S~SS 级：生物电流微操、可控磁约束聚变辅助与城市级电磁护盾；SSS~UR 级：分子键/电子云级电磁重构与行星级磁极权能（高负荷极耗精神）。' },
  { id: 'vibranium', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'S', tier: 't-s', name: '瓦坎达文明传承（心形草＋振金科技树）', range: '起步 C → 上限 S', intro: '心形草赐予的超凡体魄，叠加完整瓦坎达振金冶金、舒睿式尖端工程与医疗科技体系。', effect: 'C~B 级：超凡体魄、夜视抗毒与基础声波/全息金珠通讯；A~S 级：振金动能吸收战衣、声波武装、医疗修复珠、能量护盾与悬浮飞行器架构（振金矿源极度稀缺，须借探测或特殊机缘发掘与替代合金过渡）。' },
  { id: 'doom', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '毁灭博士·科技与秘术双修总纲', range: '双修总纲 C → 上限 SSS', intro: '维克托·冯·杜姆式的铁血统御与魔导工业巅峰融合：左手顶尖动力军工，右手古老维度秘术。', effect: 'C~B 级：重型秘术赋能外骨骼、精神护盾与自动化毁灭哨兵原型；A~S 级：魔导聚变动力甲、能量吸收力场、维度侦察与全自动机械军团；SS~SSS 级：高阶时空/维度秘术与复合魔导要塞体系（同时受材料工业与秘术反噬双约束）。' },
  { id: 'reed', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'UR', tier: 't-ur', name: '里德·理查兹·多元维度基础科学智慧', range: '理论总纲 C → 上限 UR', intro: '漫威第一理论物理与跨维科学家大脑，专注底层材料学、维度空间与分子级基因重构。', effect: 'C~B 级：不稳定分子自适应材料、高效能源电池与顶级生物医药研发；A~S 级：空间折叠仓储舱、反重力推进与基因级抗病毒血清；SS~UR 级：负区反物质能源、跨维门扉与维度级战略造物（极度依赖顶级实验室与基础工业底座）。' },
  { id: 'sorcerer', univ: 'marvel', univLabel: '漫威', startRank: 'D', cap: 'SSS', tier: 't-sss', name: '至尊法师·维山帝秘术体系', range: '起步 D → 上限 SSS', intro: '卡玛泰姬正统维山帝全卷传承：悬戒空间门、镜像维度、秘术炼器与防护结界完整法系。', effect: 'D~C 级：基础法盾、能量兵刃与短距悬戒传送；B~S 级：跨洲空间门、镜像维度避难、灵魂出窍侦察与秘术法器炼制；SS~SSS 级：大范围要塞结界封锁与高阶时空秘法（重精神负荷，忌触黑魔法）。' },
  { id: 'asgard', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '阿斯加德神族血脉与卢恩传承', range: '起步 C → 上限 SSS', intro: '九界神族高密度长寿神躯，叠加雷霆权能、阿斯加德卢恩符文锻造与彩虹桥空间感应。', effect: 'C~B 级：抗弹神躯与彻底免疫 P-0 病毒；A~S 级：徒手唤雷、卢恩符文强化冷热兵器与防具；SS~SSS 级：风暴雷霆神力全开与跨洲彩虹桥短距折跃感应（高阶雷暴极易暴露）。' },
  { id: 'phoenix', univ: 'marvel', univLabel: '漫威', startRank: 'D', cap: 'UR', tier: 't-ur', name: '欧米茄念动力·凤凰生命之火', range: '起步 D → 上限 UR', intro: '欧米茄级精神念力与心灵感应潜质，体内深处沉睡着原初宇宙生命与重生之火。', effect: 'D~C 级：隔空控物、近身念力盾与浅层情绪感应；B~S 级：分子力场操控、心灵防护与焚灭尸潮的高温烈焰；SS~UR 级：大范围凤凰生命火湮灭与细胞级再生（须稳守心境防反噬）。' },
  { id: 'symbiote', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'SS', tier: 't-ss', name: '克林塔完美共生体演化树', range: '起步 C → 上限 SS', intro: '与灵魂基因 100% 共鸣的零噬主高阶共生体，具备持续吸收生物数据并自适应演化的潜力。', effect: '意念瞬覆生物战衣，从 C 级演化至 SS 级，解锁巨力、断肢再生、光学拟态、冷兵幻化、360°警戒、免疫 P-0 及逐步抗性驯化；畏强高频声波与超高温烈焰，须高蛋白进食。' },
  { id: 'serum', univ: 'marvel', univLabel: '漫威', startRank: 'C', cap: 'A', tier: 't-a', name: '厄斯金生物基因工程总纲（超兵血清）', range: '起步 C → 上限 A', intro: '零副作用人类巅峰基因强化，叠加完整的现代基因强化与抗病毒生物工程理论。', effect: '自身力量、敏捷、免疫与思维跃升至 C~A 级人类顶点，并可在顶级 BSL-4 实验室与稀缺原料条件下，逐步攻关 P-0 抗病毒血清与极少数核心骨干的定向体质强化。' },

  // ===== 🐉 龙珠宇宙（7项 · 气武道与万能科技树）=====
  { id: 'saiyan', univ: 'db', univLabel: '龙珠', startRank: 'D', cap: 'UR', tier: 't-ur', name: '赛亚人战斗血脉与气武道总纲', range: '起步 D → 上限 UR', intro: '战斗民族纯粹血脉与完整「气（Ki）」武道体系，具备无上限体魄潜能与濒死战力跃升（Zenkai）。', effect: 'D~C 级：体魄爆发、内息气感与气息感知；B~A 级：舞空术、气功波、爆发增幅与重伤痊愈大跃升；S~UR 级：突破超级赛亚人诸阶变身并可领悟远距气感瞬间移动。代价：日常热量食量极高，高阶变身负荷极大。' },
  { id: 'capsule', univ: 'db', univLabel: '龙珠', startRank: 'E', cap: 'SS', tier: 't-ss', name: '布尔玛·万能胶囊与龙珠黑科技智慧', range: '科技总纲 E → 上限 SS', intro: '布里夫父女级巅峰空间压缩与全能工程大脑，涵盖万能胶囊、重力室、探测仪与反重力飞船全系黑科技。', effect: '初阶：手搓质量空间压缩胶囊（封装装甲车/机库/模块建筑）、战斗力/生命探测仪；中高阶：多倍重力训练室、高密清洁能源与反重力超音速飞行器；顶阶：人造人机电解析与高阶时空装置理论（受真实工坊与特种耗材制约）。' },
  { id: 'ui', univ: 'db', univLabel: '龙珠', startRank: 'C', cap: 'UR', tier: 't-ur', name: '自在极意功·无我武道极境', range: '起步 C → 上限 UR', intro: '凌驾众神的无我武道极境，身体无需经大脑思考即可对一切袭击作出本能完美闪避与反击。', effect: 'C~B 级：危急直觉与本能自避；A~SS 级：步入银瞳「兆」境无死角反击；SSS~UR 级：银焰加身达神域攻防。代价：极度依赖绝对冷静心境，情绪波动即溃散且巨耗精力。' },
  { id: 'timechamber', univ: 'db', univLabel: '龙珠', startRank: 'E', cap: 'SSS', tier: 't-sss', name: '精神时光屋·独立时空修炼门扉', range: '时空修炼场（上限 SSS）', intro: '可于隐蔽空室开启通往纯白异空间的独立修炼与科研门扉，内外存在巨大时间流速差。', effect: '初始每日限入外界 1 小时（内部约 12~24 小时），内设恒温维生、可控多倍重力与科研工作区，随段位可逐步微调环境；禁入大型活物群，长居须防精神孤寂。' },
  { id: 'android_core', univ: 'db', univLabel: '龙珠', startRank: 'C', cap: 'SS', tier: 't-ss', name: '盖洛博士·人造人永动生物机电学', range: '起步 C → 上限 SS', intro: '自身植入隐蔽微缩永动能源炉与生物强化结构，并掌握高阶生物机电改造与能量吸收回路知识。', effect: '体能与气能永不枯竭、免疫疲劳窒息、无法被常规生命探测锁定，可连续高强度格斗与能量输出；高阶可结合工坊研发能量护盾与外设机械义体（躯体受重创仍须精密维护）。' },
  { id: 'namek_regen', univ: 'db', univLabel: '龙珠', startRank: 'D', cap: 'S', tier: 't-s', name: '那美克星龙族血脉与超速再生', range: '起步 D → 上限 S', intro: '那美克星战士的超凡细胞再生、低耗维生体质与龙族疗愈潜能。', effect: '只要头颅核心未被毁灭，即可消耗体力与水分瞬间再生断肢重伤，平日仅靠洁净饮水可极长时间维生；高阶可觉醒定向外伤疗愈与精妙气息同化（大规模再生极耗体能）。' },
  { id: 'kame_kai', univ: 'db', univLabel: '龙珠', startRank: 'D', cap: 'SS', tier: 't-ss', name: '龟仙流与界王星武道体系', range: '起步 D → 上限 SS', intro: '最扎实系统的地球与界王武道传承，无血脉依赖，凭苦修与悟性步步登天。', effect: 'D~C 级：根基打磨、聚气龟派气功与太阳拳致盲；B~A 级：舞空术、多倍重力锻体与界王拳短时战力倍增；S~SS 级：高倍界王拳精细控气与元气凝聚（超负荷爆发会带来真实肌肉反噬）。' },

  // ===== ⚡ DC 宇宙（8项 · 韦恩/卢瑟智慧、氪星与新神科技）=====
  { id: 'batman', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'A', tier: 't-a', name: '蝙蝠侠·韦恩巅峰智慧与战术总纲', range: '智慧总纲 C → 上限 A', intro: '集百派实战格斗、刑侦侧写、跨国暗战情报、韦恩军工科技树与「全威胁反制预案大脑」于一身的凡人顶点。', effect: '零超自然副作用，擅长打造高保密地下基地、防弹战术载具、隐身战机、全域情报监听网（兄弟眼）及针对任何势力/变异体的精准反制方案。' },
  { id: 'luthor', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'SS', tier: 't-ss', name: '卢瑟·莱克斯集团超人类与军工科技智慧', range: '财阀科技 C → 上限 SS', intro: '顶级跨国财阀资本暗战大脑，叠加高能逆向工程、基因克隆医疗与轨道军工武器架构。', effect: 'C~B 级：资本并购、顶级药企/防务体系搭建与基因修复研究；A~SS 级：氪星对抗级重型动力战甲、高能激光卫星阵列与先进生物工程（极度依赖庞大资金链与实体工业集群）。' },
  { id: 'krypton', univ: 'dc', univLabel: 'DC', startRank: 'D', cap: 'UR', tier: 't-ur', name: '氪星血脉与孤独堡垒晶体传承', range: '起步 D → 上限 UR', intro: '氪星遗民体质（黄太阳照射持续充能，默认 0h 起步），高阶附带氪星生物法典与晶体能源建筑科技领悟。', effect: '随黄太阳日照逐步解锁钢铁之躯、热视线、飞行、自愈、极速与超感，从 D 级晋升至 UR；高阶可依托晶体介质构筑孤岛级能源与信息库（弱点：红太阳、氪石与早期低充能）。' },
  { id: 'speedforce', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'UR', tier: 't-ur', name: '神速力·多元动能维度共振', range: '起步 C → 上限 UR', intro: '与多元宇宙动能维度「神速力」建立稳定链接的极速行者。', effect: 'C~B 级：子弹时间反射、超速思维与亚音速奔行；A~S 级：超音速机动、极速自愈与分子震动穿障；SS~UR 级：神速力雷电与动能窃取（巨耗热量，严禁肆意篡改时间线）。' },
  { id: 'greenlantern', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '绿灯意志戒与欧阿能量矩阵', range: '起步 C → 上限 SSS', intro: '宇宙级意志具现神戒，内置星际数据库与翻译功能，以纯粹意志将绿光化为实体造物。', effect: 'C~B 级：个人力场、飞行、简易武装与扫描解析；A~S 级：具现重型工程机械、载具与封闭维生罩；SS~SSS 级：要塞级防御与全域扫描（须定期以提灯充能，受意志定力制约）。' },
  { id: 'cyborg', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'SS', tier: 't-ss', name: '新神族母盒全域科技', range: '起步 C → 上限 SS', intro: '隐蔽融合于神经骨骼的微缩母盒纳米科技（外表可完全拟态常人），直连全球信息与机械脉络。', effect: 'C~B 级：灾前无痕渗透安防/金融网络与反追踪；A~S 级：意念操控无人机群、卫星、雷达与基地防线；SS 级：形态重构重武、物质微调与短距音爆通道（消耗能源）。' },
  { id: 'amazon', univ: 'dc', univLabel: 'DC', startRank: 'C', cap: 'S', tier: 't-s', name: '亚马逊半神战技与神造武备', range: '起步 C → 上限 S', intro: '天堂岛半神级体魄、古希腊巅峰冷兵器战技与神锻防弹武装锻造领悟。', effect: '精通刀剑、长矛、盾反与高速格斗，体魄从 C 级成长至 S 级，可徒手硬撼重型变异体并用盾刃精妙偏转火力，极耐持久血战。' },
  { id: 'constantine', univ: 'dc', univLabel: 'DC', startRank: 'D', cap: 'S', tier: 't-s', name: '康斯坦丁·隐秘神秘学与结界博弈', range: '起步 D → 上限 S', intro: '游走于灰色地带的现代神秘学智谋大师，以极小代价撬动防护结界、驱散封印与暗影博弈。', effect: 'D~B 级：极强骗术交涉、反追踪隐匿结界、精神抗性与危险直觉；A~S 级：大型据点防窥/防护秘印、精神震撼与绝境翻盘秘术（严守神秘学等价代价原则）。' },

  // ===== 🧬 硬核科幻与生化工业（12项 · 全系重工/生物/赛博树）=====
  { id: 'stc_template', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SSS', tier: 't-sss', name: 'STC 黄金时代黑暗科技总纲（战锤40K）', range: '工业总纲 C → 上限 SSS', intro: '封存着人类黄金时代工业圣杯的标准建造模板（STC），堪称灾后从零重塑星际工业文明的终极蓝图库。', effect: '随冶金与机床升级逐步解锁高密固态电池、陶钢/精金复合装甲、自动铸造产线、单兵动力甲、等离子/激光防御塔乃至无畏机甲与雷鹰空天艇（严格受矿产冶炼与电力约束）。' },
  { id: 'red_queen', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '保护伞·生物工程与地下蜂巢全体系', range: '生化基建 C → 上限 SS', intro: '顶层防御 AI「红后」底层架构，叠加地下多层防爆蜂巢工程、BSL-4 抗病毒研发与现代生物医疗树。', effect: '擅长构建全封闭地下蜂巢堡垒、全自动 48h 检疫隔离闸门与激光防线，并可在实验室攻克 P-0 抗病毒血清、细胞修复液与基因医疗（受生物耗材与供电约束）。' },
  { id: 'wandering_earth', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '流浪地球·重核聚变与行星级基建总纲', range: '大国重工 C → 上限 SS', intro: '硬核重工业美学巅峰：重元素聚变电站、万人地下城封闭生态循环、550W 量子超算与极端环境重工体系。', effect: 'C~B 级：巨型地下掩体恒温生态循环、特种重卡与外骨骼工程机械；A~S 级：550W/MOSS 级离线量子超算中枢、模块化全封闭农牧城；SS 级：重元素聚变电站与大陆级能源工程网。' },
  { id: 'swordholder', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '三体·面壁者战略智慧与前沿基础物理', range: '战略物理 C → 上限 SSS', intro: '冷酷如冰的面壁者/执剑人战略威慑大脑，叠加纳米飞刃、可控核聚变与强互作用力表面材料前沿物理洞察。', effect: 'C~B 级：顶级地缘博弈心理威慑与飞刃级超高强纳米材料；A~S 级：无工质/可控核聚变推进与超高防装甲；SS~SSS 级：强互作用力表面材料与微观高维传感理论（高度依赖精密工业）。' },
  { id: 'blackwall', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '黑墙协议与赛博义体工程智慧（2077）', range: '网控义体 C → 上限 SSS', intro: '赛博朋克「黑墙」之外的顶级全域信息渗透架构，叠加零赛博精神病军规义体研发工程树。', effect: 'C~B 级：灾前无痕渗透金融/安防网络、反追踪与冰墙防御；A~S 级：接管无人机蜂群、卫星基站与研发神经反射/光学迷彩义体；SS~SSS 级：全域电子战压制与自研强 AI 防火墙。' },
  { id: 'gundam_tech', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '高达·米诺夫斯基物理与机动战士工程学', range: '机甲工程 C → 上限 SS', intro: '米诺夫斯基粒子物理学、小型核聚变反应炉、光束武装与泛用人形机甲/封闭生态圈完整工程树。', effect: 'C~B 级：米氏粒子电子/雷达屏蔽干扰与重型动力外骨骼；A~S 级：小型核聚变动力装甲载具、封闭农业生态圈与高机动泛用机甲；SS 级：光束步枪与特种复合装甲量产体系。' },
  { id: 'rick_tech', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'UR', tier: 't-ur', name: '瑞克·跨维度疯狂工程与便携黑科技智慧', range: '疯狂科研 C → 上限 UR', intro: '打破常规学科壁垒的疯狂科学家大脑，擅长用有限工业材料手搓便携力场、高密能源与奇诡防卫造物。', effect: 'C~B 级：便携能量盾、全自动追踪炮台、极速外伤修复枪与微缩电池；A~S 级：微型折叠储能盒、反重力载具与基因重写药剂；SS~UR 级：跨界高维工程造物（仍须遵守现实材料与能源守恒约束）。' },
  { id: 'astartes', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '星际战士基因种子与阿斯塔特锻造学', range: '起步 C → 上限 SS', intro: '十九道超人生物器官逐步激活（双心脏/多肺/陶钢骨/无畏意志），附带爆弹枪与动力甲锻造体系。', effect: '免疫 P-0 病毒与绝大多数毒素，极短睡眠满状态运转，肉身从 C 级攀升至 SS 级；结合工业母机可逐步自产爆弹军械与重型动力甲。' },
  { id: 'blacklight', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '黑光生物原体演化树（虐杀原形）', range: '起步 C → 上限 SS', intro: '绝对受控的完美生物进化病毒原体，可吞噬高能生物质持续重组与优化基因链。', effect: '彻底免疫 P-0 病毒，随进化从 C 级攀升至 SS 级，解锁断肢再生、精准外形拟态、生物利刃/重甲重构与猎手感知；高强度切换须消耗巨量蛋白质与热量。' },
  { id: 'compound_v', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'SS', tier: 't-ss', name: '化合物 V 完美原液（黑袍）', range: '起步 C → 上限 SS', intro: '剔除精神失控与副作用的纯净现代超人类基因原液，无魔法外衣、纯硬核超人类质感。', effect: '随细胞融合由 C 级跃升至 SS 级，逐步解锁防弹钢铁体魄、恐怖巨力、高空飞行、热视线与超级五感。' },
  { id: 'wesker', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'S', tier: 't-s', name: '威斯克完美融合体（生化）', range: '起步 C → 上限 S', intro: '万中无一的顶级生化基因完美适配体，绝对理智下的极速残影与恐怖近身格杀力。', effect: '彻底免疫 P-0 病毒，具备鬼魅残影短距闪现、徒手偏转近距弹道与惊人抗击打能力；高频极限爆发需定期高能营养补给。' },
  { id: 'sandevistan', univ: 'scifi', univLabel: '科幻生化', startRank: 'C', cap: 'S', tier: 't-s', name: '斯安威斯坦神经超频（2077）', range: '起步 C → 上限 S', intro: '隐蔽内嵌于脊柱的军规级神经反射加速器（外表零破绽、无赛博精神病副作用）。', effect: '开启后数秒内周遭时间近乎静止，可在敌人拔枪或尸群扑落前完成全套斩首清场与换位，冷却期间须缓冲神经负荷。' },

  // ===== 🌀 日漫高燃体系（10项 · 法则/血继/炼金/科研全系）=====
  { id: 'sharingan', univ: 'anime', univLabel: '日漫高燃', startRank: 'D', cap: 'UR', tier: 't-ur', name: '写轮眼→轮回眼血继全系（火影）', range: '起步 D → 上限 UR', intro: '由动态洞察瞳术一路蜕变至神威空间与轮回六道物理法则的终极血继体系。', effect: 'D~B 级：极致动态视力、瞬间拷贝体术枪术与幻术审讯；A~S 级：解锁空间虚化/高能武装护体；SS~UR 级：引力斥力掌控与全域视野（重眼部与精神负荷）。' },
  { id: 'orochimaru', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'SS', tier: 't-ss', name: '大蛇丸·禁术生物科研与永生基因学', range: '生物科研 C → 上限 SS', intro: '极致冷静的生物科研鬼才体系：细胞级再生、基因移植、毒理免疫与生物兵器深度解析。', effect: 'C~B 级：自身极强抗毒自愈、软体柔韧与顶级生物实验室科研效率；A~SS 级：定向基因修复、抗 P-0 病毒疫苗/血清研发与极限延寿再生科技（须依托实验设备与样本）。' },
  { id: 'limitless', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'UR', tier: 't-ur', name: '六眼与无下限空间法则（咒术）', range: '起步 C → 上限 UR', intro: '微观级信息解析之眼叠加基于空间收敛、斥力与引力的完整空间法则。', effect: 'C~B 级：极致精力微操与近身空间减速力场；A~S 级：常规子弹、抓咬与毒液无法触体；SS~UR 级：空间斥力轰击与短距空间折跃（高阶极耗脑力）。' },
  { id: 'alchemy_fma', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'SS', tier: 't-ss', name: '炼金术·等价交换与贤者工业学（钢炼）', range: '物质重构 C → 上限 SS', intro: '洞悉一切物质的分子与元素构成，严守「等价交换」原则现场分解并重构金属、混凝土与精密机械。', effect: 'C~B 级：快速修械、现场以废墟钢材与水泥瞬间重构防爆墙/掩体/弹壳；A~SS 级：特种合金提纯、医疗炼丹与大规模要塞级炼成阵（严守质量与元素守恒，绝不凭空造物）。' },
  { id: 'limiter', univ: 'anime', univLabel: '日漫高燃', startRank: 'D', cap: 'UR', tier: 't-ur', name: '生物限制器松动（一拳超人）', range: '起步 D → 上限 UR', intro: '打破基因天花板，不存在凡人的力量、速度与恢复上限。', effect: '无花哨技能，但每一次高强度实训、负重与血战都转化为扎实的永久体魄暴涨，从 D 级硬练至 UR 级一拳清场（需脚踏实地锤炼，不掉头发）。' },
  { id: 'stand_power', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '精神替身全系觉醒（JOJO）', range: '起步 C → 上限 SSS', intro: '精神能量凝练而成的专属高精密具象替身（常人不可见），随精神成长持续演化。', effect: '开局可自定核心方向（精密高速强攻 / 物质修复重构 / 短时凝滞 / 远程侦察），从 C 级成长至 SSS 级；替身受伤将按比例反馈本体。' },
  { id: 'newtype', univ: 'anime', univLabel: '日漫高燃', startRank: 'D', cap: 'SS', tier: 't-ss', name: '新人类（NT）空间感知与精神感应框架', range: '起步 D → 上限 SS', intro: '超越五感的空间直觉与量子脑波感应，天生属于钢铁、空天与无人机集群的王牌统帅。', effect: '超远距预判敌意伏击、直觉洞察他人真实动机，驾驶战车、战机与操控无人机蜂群时人机合一，精准度突破人类生理极限。' },
  { id: 'heavenly_body', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'S', tier: 't-s', name: '天与咒缚·纯粹怪物肉体（咒术）', range: '起步 C → 上限 S', intro: '舍弃一切神秘能量，换取打破物理常识的纯粹肉体强度、极速与野兽五感。', effect: '五感洞穿废墟迷雾，力量与爆发从 C 级直冲 S 级，免疫异常精神干扰，仅凭冷热兵器即可正面撕碎高阶变异体。' },
  { id: 'sun_breath', univ: 'anime', univLabel: '日漫高燃', startRank: 'D', cap: 'S', tier: 't-s', name: '通透世界与日之呼吸全传（鬼灭）', range: '起步 D → 上限 S', intro: '全集中极限呼吸法与「通透世界」洞察境结合，将人类剑术、止血控温与体能推向非人领域。', effect: '看穿对手肌肉发力与动作死角，极大强化心肺耐力与近战斩击爆发，在弹药稀缺的冷兵器尸战中宛如静音收割机。' },
  { id: 'ackerman', univ: 'anime', univLabel: '日漫高燃', startRank: 'C', cap: 'A', tier: 't-a', name: '阿克曼战斗本能与立体机动（巨人）', range: '起步 C → 上限 A', intro: '体内沉睡的历代实战精英战斗记忆瞬间苏醒，兼具怪物级白刃反应与立体机动天赋。', effect: '免疫记忆篡改与恐慌崩盘，复杂废墟、楼宇与密林中的高速游击、钩索机动与零失误斩首独步末世。' },

  // ===== ⚔️ 写实特工、武道与现代战略（7项 · 硬核无玄幻违和感）=====
  { id: 'guoshu', univ: 'tactical', univLabel: '特工武道', startRank: 'D', cap: 'A', tier: 't-a', name: '国术宗师·丹劲化劲与人体大药', range: '东方武道 D → 上限 A', intro: '明劲、暗劲、化劲、丹劲直至打破虚空见神不坏的纯粹东方武道体系，与写实锻体、呼吸气血无缝契合。', effect: 'D~C 级：明暗化劲发力、寸劲透骨与强横脏腑气血；B~A 级：抱丹坐胯、毛孔感应危机、徒手裂钢板与一羽不能加的恐怖身法（靠真实站桩打磨与食补步步精进）。' },
  { id: 'spymaster', univ: 'tactical', univLabel: '特工武道', startRank: 'D', cap: 'S', tier: 't-s', name: '情报局长·全球暗网与政商博弈大脑', range: '权谋战略 D → 上限 S', intro: '纯写实无超凡权谋天花板：洞悉全球情报机构、跨国离岸金融、军贸灰市与危机公关的底层运作逻辑。', effect: '极度擅长构建多层白手套防火墙、反侦察反渗透、策反拉拢各国高管与建立跨区废土情报网，让一切现实阻力化为手中筹码。' },
  { id: 'matrix_one', univ: 'tactical', univLabel: '特工武道', startRank: 'C', cap: 'SS', tier: 't-ss', name: '救世主协议与技艺矩阵灌输（黑客帝国）', range: '起步 C → 上限 SS', intro: '大脑可如高速硬盘般瞬间掌握百家格斗术、全载具驾驶与专业工程技艺，并渐进觉醒子弹时间与电子干涉。', effect: 'C~B 级：全套特工级格斗/枪械/载具/工程技艺灌输；A~S 级：极限子弹时间闪避与单人破局；SS 级：近距电磁脉冲干扰电子设备与自动武器。' },
  { id: 'john_wick', univ: 'tactical', univLabel: '特工武道', startRank: 'C', cap: 'A', tier: 't-a', name: '铅笔杀神·极致枪斗与地下秩序（疾速追杀）', range: '起步 C → 上限 A', intro: '令全球地下世界闻风丧胆的终极职业杀手素养，万物皆武器、高压巷战近乎零失误。', effect: '极致近距中轴锁枪术、柔术摔投、极限换弹、防弹正装战术与全球地下灰市规则人脉洞察，以极低弹耗清剿尸群与精锐佣兵。' },
  { id: 'eagle_isu', univ: 'tactical', univLabel: '特工武道', startRank: 'D', cap: 'A', tier: 't-a', name: '伊甸血统与刺客大师传承（刺客信条）', range: '起步 D → 上限 A', intro: '蕴含稀薄先行者基因的刺客大师血脉，兼具高空跑酷暗杀身手与直觉鹰眼。', effect: '鹰眼视觉可直觉标记恶意目标、盟友、隐藏线索与结构弱点；擅长潜行渗透、无声暗杀、反侦察与抵抗精神蛊惑。' },
  { id: 'migi_arm', univ: 'tactical', univLabel: '特工武道', startRank: 'C', cap: 'S', tier: 't-s', name: '共生右臂·理性拟态战刃（寄生兽）', range: '起步 C → 上限 S', intro: '与你绝对共生、极度理性的生物形态变化右臂（平时完全拟态为普通人手，绝不夺脑）。', effect: '独立 360° 警戒视野、瞬间弹出超合金骨刃与防弹骨盾、瞬间外科缝合止血并辅助冷静战略推演（需保证宿主营养供给）。' },
  { id: 'tlou_hunter', univ: 'tactical', univLabel: '特工武道', startRank: 'D', cap: 'B', tier: 't-b', name: '末世双生猎手与手工军工（生还者/行尸）', range: '起步 D → 上限 B', intro: '千锤百炼的硬核废土生存专家集合体：声波聆听、静音弓弩与废料手工制械大师。', effect: '凝神可隔墙听辨丧尸与敌人的细微脚步呼吸轮廓，精通可回收箭矢静音弓弩、冷兵器爆头与利用废料手搓消音器、燃烧瓶与急救包。' },

  // ===== 🌌 时空、法则与原典权能（7项 · 高阶规则外挂）=====
  { id: 'chosen_one', univ: 'cosmic', univLabel: '时空法则', startRank: 'D', cap: 'UR', tier: 't-ur', name: '位面之子·因果与气运偏斜', range: '起步 D → 上限 UR', intro: '被整个大世界隐性偏爱的气运之子，学习效率、危机转折与机缘密度远超常人。', effect: '全技能与科研领悟速度成倍提升，绝境中总能捕捉到转瞬即逝的生路与稀缺线索，关键博弈与随机事件显著向有利方向偏斜（不违背物理底线）。' },
  { id: 'pocket_dim', univ: 'cosmic', univLabel: '时空法则', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '概念级空间折叠与便携维度舱', range: '空间基建 C → 上限 SSS', intro: '可在真实门扉、地库或重型载具内部锚定独立折叠空间，彻底突破占地面积与隐蔽性瓶颈。', effect: 'C~B 级：展开数百平米隐蔽无菌实验室或仓储舱；A~S 级：折叠出数千平米地下机库、水培农场与避难所；SS~SSS 级：多入口联通的小型独立亚空间堡垒（水电能源与物资仍须从现实接入补给）。' },
  { id: 'timestop', univ: 'cosmic', univLabel: '时空法则', startRank: 'B', cap: 'SSS', tier: 't-sss', name: '时间凝滞·微域法则', range: '起步 B → 上限 SSS', intro: '强行冻结周遭局部时间流逝的稀有法则底牌，期间仅自身与随身物可自由行动。', effect: '初始持续约 5~10 秒、每日限 3 次，随段位与精神力跃升逐步延长凝滞时长与覆盖半径；极耗心神体力，冷却期内不可连发。' },
  { id: 'babylon_vault', univ: 'cosmic', univLabel: '时空法则', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '王之财宝·人类文明原典军械库', range: '起步 C → 上限 SSS', intro: '可将已收录的现实冷热兵器、载具与工业原型存入专属空间阵列，自动解析优化并随心念多维投射。', effect: '收录装备越精良威力越强，C~A 级可实现无声冷兵/穿甲弹幕齐射与自动回收，S~SSS 级可形成覆盖战场的重装火力与装备展开天幕（须先收录真实原型）。' },
  { id: 'avalon_sheath', univ: 'cosmic', univLabel: '时空法则', startRank: 'C', cap: 'SSS', tier: 't-sss', name: '阿瓦隆·绝对庇护之鞘', range: '起步 C → 上限 SSS', intro: '与灵魂绑定的理想乡庇护概念，赋予携带者近乎不朽的续命底牌与绝对隔绝屏障。', effect: '常驻高速自愈与抗毒抗衰；濒死自动触发保命稳态，主动解放可撑起数秒隔绝一切物理/热能/病毒冲击的绝对屏障（长冷却，极耗精神）。' },
  { id: 'kyoka', univ: 'cosmic', univLabel: '时空法则', startRank: 'C', cap: 'SS', tier: 't-ss', name: '镜花水月·五感与认知支配', range: '起步 C → 上限 SS', intro: '防不胜防的顶级感官幻觉掌控，令受术者所见所闻尽在编织之中。', effect: 'C~B 级：制造局部视听错觉脱身或隐匿物资；A~SS 级：在特定触发条件下深度篡改多人五感，瓦解审讯防线或令敌对武装自相残杀（重精神负荷）。' },
  { id: 'shadow_stealth', univ: 'cosmic', univLabel: '时空法则', startRank: 'C', cap: 'S', tier: 't-s', name: '幽影绝对隐匿', range: '起步 C → 上限 S', intro: '将自身与随身装备彻底抽离可见光、红外热成像与常规声纹侦测的终极潜行权能。', effect: '隐匿期间可自由潜入、开锁与无声搬运（触碰外界仍产生物理位移）；初始每日限 3 次、每次约 15 分钟，随段位延长持续时间并缩减冷却。' }
];

const selPowers = new Set();
const selSystems = new Set();
const selFate = new Set();
let activePowerTab = 'all';
let activePowerTier = 'ALL';
let activeFateTab = 'all';
let activeFateTier = 'ALL';
let fateLimit = 3;
let currentOffsetDays = -365;

const DRAFT_KEY = 'apoc_zombie_world_dossier_draft_v400';
const LEGACY_DRAFT_KEY = 'apoc_zombie_world_dossier_draft_v311';
const ADV_IDS = ['pLook','pPersonality','pSkill','pFamily','pLove','pSocial','pGoal','pBaseLock'];
const FIELD_IDS = ['timeOffsetSelect','customOffsetDays','pTimeNote','pLocation','pName','pGender','pAge','pRaceNote','pJob','pWealth','pScene','pBg','pLook','pPersonality','pSkill','pFamily','pLove','pSocial','pGoal','pBaseLock','pRace','tierMode','customSys','customFate'];

function jumpTo(id, btn) {
  document.querySelectorAll('.step-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
function setMainTab(tab, btn) {
  document.querySelectorAll('#loadoutMainTabs .main-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
  const target = document.getElementById('pane-' + tab);
  if (target) target.classList.add('active');
}
function onTimePresetChange() {
  const val = document.getElementById('timeOffsetSelect').value;
  if (val !== 'custom') {
    currentOffsetDays = parseInt(val, 10);
    document.getElementById('customOffsetDays').value = currentOffsetDays;
  } else {
    const cv = parseInt(document.getElementById('customOffsetDays').value, 10);
    currentOffsetDays = isNaN(cv) ? -365 : cv;
  }
  renderEraCard(); updatePreview();
}
function onCustomDaysInput() {
  const cv = parseInt(document.getElementById('customOffsetDays').value, 10);
  if (isNaN(cv)) return;
  currentOffsetDays = Math.max(-3650, Math.min(1825, cv));
  const sel = document.getElementById('timeOffsetSelect');
  sel.value = [...sel.options].some(o => o.value === String(currentOffsetDays)) ? String(currentOffsetDays) : 'custom';
  renderEraCard(); updatePreview();
}

function getRegionHint(loc) {
  const s = (loc || '').trim();
  if (!s) return '全球大世界：按你填写的国家/城市动态加载当地 2018-2019 真实枪法、金融监管与高管商业文化。';
  if (/美|西雅图|纽约|洛杉矶|明尼|德州|加州|芝加哥|华盛顿|USA|US/i.test(s)) return '🇺🇸 北美/盎撒生态：直率结果导向、律师/CPA前置、重书面免责条款；枪械受 ATF＋州法双轨与签证豁免（18 U.S.C. § 922）制约。';
  if (/中国|北京|上海|深圳|广州|成都|杭州|重庆|武汉|西安|南京|大陆/i.test(s)) return '🇨🇳 中国大陆生态：极严枪爆管制，筹备重心转向三防建筑加固、离网水电粮药与跨境架构；商界重圈层背书、政策红线与实控人信用。';
  if (/香港|中环|HK/i.test(s)) return '🇭🇰 香港离岸枢纽：跨境资本、私行与家办通道极高效，但 2018-2019 CRS/AML 穿透审查严格；高密度都市爆发窗口须提前备好海空撤离。';
  if (/新加坡|SG/i.test(s)) return '🇸🇬 新加坡枢纽：法治透明、离岸信托与东南亚航运中心；粮水高度依赖进口，爆发前须提前锁定外海/陆路补给纵深。';
  if (/瑞士|苏黎世|日内瓦|德|法|欧|伦敦|英/i.test(s)) return '🇪🇺 欧陆/瑞士生态：技术认证、环保工时与私行资金来源（SOF/SOW）极其刚性，瑞士/捷克合规靶场相对宽容，英德法枪法极严。';
  if (/日|东京|大阪|京都|北海道/i.test(s)) return '🇯🇵 日本生态：《枪刀法》极严但民用防灾储备生态全球顶尖；大企业礼数周全、极重内部禀议会签与长期信用，绝不因砸钱当场破规。';
  if (/迪拜|阿联酋|中东|沙特/i.test(s)) return '🇦🇪 中东离岸枢纽：资本实用主义与免税友好，重主权/家族办公室背书；极端高温与淡水依赖海水淡化，断电后维生门槛极高。';
  return '🌐 属地动态推演：将按「' + s + '」当地 2018-2019 真实法治强度、枪械监管、外汇金融与高管文化动态裁决。';
}
function pickRegion(loc) {
  const el = document.getElementById('pLocation');
  if (el) { el.value = loc; onLocationChange(); showToast('📍 已切换开局地点：' + loc); }
}
function onLocationChange() { renderEraCard(); updatePreview(); }
function pickWealth(val) {
  const el = document.getElementById('pWealth');
  if (el) { el.value = val; updatePreview(); showToast('💰 已填入参考资产模板（可继续细改）'); }
}
function clearLoadoutOnly() {
  selPowers.clear(); selSystems.clear(); selFate.clear();
  renderAbilities(); renderFates(); updatePreview();
  showToast('🧹 已清空全部能力、系统与命运（纯硬核凡人模式）');
}

function renderEraCard() {
  const info = computeTimelineInfo(currentOffsetDays);
  document.getElementById('eraPreviewCard').innerHTML = `
    <div class="era-date">📅 自动锁定日期：${info.dateStr} ｜ ${info.relLabel}</div>
    <div class="era-meta">⏳ 阶段：${info.phase}</div>
    <div class="era-desc"><strong>🌐 世界状态：</strong>${info.worldState}</div>
    <div class="era-desc"><strong>📈 年代宏观：</strong>${info.macroData}</div>
    <div class="era-desc"><strong>☣️ 病毒态势：</strong>${info.virusStatus}</div>
    <div class="era-desc"><strong>🏛️ 属地生态：</strong>${getRegionHint(document.getElementById('pLocation')?.value || '')}</div>
  `;
}

function computeTierRecommendation() {
  const pList = POWERS.filter(p => selPowers.has(p.id));
  const fList = FATES.filter(f => selFate.has(f.id));
  let bestStartIdx = 0, bestCapIdx = 0, drivers = [];
  pList.forEach(p => {
    const sIdx = TIER_ORDER.indexOf(p.combatFloor || 'E');
    if (sIdx > bestStartIdx) bestStartIdx = sIdx;
    if (sIdx > 0) drivers.push(p.name);
  });
  fList.forEach(f => {
    const sIdx = TIER_ORDER.indexOf(f.startRank || 'D');
    const cIdx = TIER_ORDER.indexOf(f.cap || 'S');
    if (sIdx > bestStartIdx) bestStartIdx = sIdx;
    if (cIdx > bestCapIdx) bestCapIdx = cIdx;
    drivers.push(`${f.name}(${f.startRank}→${f.cap})`);
  });
  const autoStartKey = TIER_ORDER[bestStartIdx];
  const autoCapKey = TIER_ORDER[Math.max(bestStartIdx, bestCapIdx)];
  const mode = document.getElementById('tierMode')?.value || 'auto';
  if (mode !== 'auto') {
    return { finalLabel: mode, isAuto: false, capKey: autoCapKey, reason: `玩家手动锁定开局段位（${drivers.length ? '已载入 ' + drivers.slice(0, 3).join('、') : '自由设定'}）。` };
  }
  const hasGrowth = bestCapIdx > bestStartIdx;
  return {
    finalLabel: TIER_LABELS[autoStartKey], isAuto: true, capKey: autoCapKey,
    reason: drivers.length
      ? `依据已选【${drivers.slice(0, 3).join('、')}${drivers.length > 3 ? '…' : ''}】自动核算起步段位${hasGrowth ? '（最高成长潜力 ' + autoCapKey + '）' : ''}。`
      : '未选择超凡战斗类能力/命运，默认以真实凡人 E 级起步（纯写实求生体验）。'
  };
}

function toggleFateLimit() {
  fateLimit = fateLimit === 3 ? 99 : 3;
  document.getElementById('fateLimitBtn').textContent = fateLimit === 3 ? '上限：3项（切无上限）' : '上限：无上限（切回3项）';
  renderFates(); updatePreview();
}
function setPowerTab(tab, btn) { activePowerTab = tab; document.querySelectorAll('#powerTabs .tab').forEach(el => el.classList.remove('active')); if (btn) btn.classList.add('active'); renderAbilities(); }
function setPowerTier(tier, btn) { activePowerTier = tier; document.querySelectorAll('#powerTierPills .t-pill').forEach(el => el.classList.remove('active')); if (btn) btn.classList.add('active'); renderAbilities(); }
function setFateTab(tab, btn) { activeFateTab = tab; document.querySelectorAll('#fateTabs .tab').forEach(el => el.classList.remove('active')); if (btn) btn.classList.add('active'); renderFates(); }
function setFateTier(tier, btn) { activeFateTier = tier; document.querySelectorAll('#fateTierPills .t-pill').forEach(el => el.classList.remove('active')); if (btn) btn.classList.add('active'); renderFates(); }

function getFilteredPowers() {
  const q = (document.getElementById('powerSearch')?.value || '').trim().toLowerCase();
  return POWERS.filter(p => (activePowerTab === 'all' || p.cat === activePowerTab) && (activePowerTier === 'ALL' || p.rank === activePowerTier) && (!q || (p.name + p.tag + p.desc + p.catLabel + p.rank).toLowerCase().includes(q)));
}
function getFilteredFates() {
  const q = (document.getElementById('fateSearch')?.value || '').trim().toLowerCase();
  return FATES.filter(f => (activeFateTab === 'all' || f.univ === activeFateTab) && (activeFateTier === 'ALL' || f.cap === activeFateTier) && (!q || (f.name + f.univLabel + f.range + f.intro + f.effect + f.cap).toLowerCase().includes(q)));
}
function renderGlobalSelected() {
  const pills = [
    ...POWERS.filter(p => selPowers.has(p.id)).map(p => `<span class="sel-pill" onclick="togglePower('${p.id}')">⚡ [${p.rank}] ${p.name} ✕</span>`),
    ...SYSTEMS.filter(s => selSystems.has(s.id)).map(s => `<span class="sel-pill" onclick="toggleSys('${s.id}')">🖥️ [${s.rank}] ${s.name} ✕</span>`),
    ...FATES.filter(f => selFate.has(f.id)).map(f => `<span class="sel-pill" onclick="toggleFate('${f.id}')">✦ [${f.univLabel}·${f.cap}] ${f.name} ✕</span>`)
  ];
  document.getElementById('globalSelectedBar').innerHTML = pills.length ? pills.join('') : '<span style="font-size:12px;color:var(--muted);">当前未勾选任何金手指或命运（纯硬核凡人求生模式；可在下方四切页自由勾选）</span>';
  document.getElementById('loadoutTotal').textContent = `已选：${selPowers.size} 能力 · ${selSystems.size} 系统 · ${selFate.size}${fateLimit === 3 ? '/3' : ''} 命运`;
}
function renderAbilities() {
  const pList = getFilteredPowers();
  document.getElementById('powerGrid').innerHTML = pList.length ? pList.map(p => `
    <div class="chip ${selPowers.has(p.id) ? 'active' : ''}" onclick="togglePower('${p.id}')">
      <div class="chip-head"><span>${p.name}</span><span class="tier ${p.tier}">${p.rank}</span></div>
      <div class="chip-meta">【${p.catLabel} · ${p.tag}】</div>
      <div class="chip-desc">${p.desc}</div>
    </div>`).join('') : '<div class="empty-tip">没有匹配当前筛选条件的能力或天赋，请切换分类或清空搜索词。</div>';
  document.getElementById('sysGrid').innerHTML = SYSTEMS.map(s => `
    <div class="chip ${selSystems.has(s.id) ? 'active' : ''}" onclick="toggleSys('${s.id}')">
      <div class="chip-head"><span>${s.name}</span><span class="tier ${s.tier}">${s.rank}</span></div>
      <div class="chip-meta">${s.tag}</div>
      <div class="chip-desc">${s.desc}</div>
    </div>`).join('');
  renderGlobalSelected();
}
function renderFates() {
  const list = getFilteredFates();
  document.getElementById('fateGrid').innerHTML = list.length ? list.map(f => `
    <div class="chip ${selFate.has(f.id) ? 'active' : ''}" onclick="toggleFate('${f.id}')">
      <div class="chip-head"><span>${f.name}</span><span class="tier ${f.tier}">潜力 ${f.cap}</span></div>
      <div class="chip-meta">【${f.univLabel} · ${f.range}】</div>
      <div class="chip-desc">${f.intro}</div>
    </div>`).join('') : '<div class="empty-tip">没有匹配当前筛选条件的命运词条，请切换宇宙或清空搜索词。</div>';
  renderGlobalSelected();
}
function togglePower(id) { if (selPowers.has(id)) selPowers.delete(id); else selPowers.add(id); renderAbilities(); updatePreview(); }
function toggleSys(id) { if (selSystems.has(id)) selSystems.delete(id); else selSystems.add(id); renderAbilities(); updatePreview(); }
function toggleFate(id) {
  if (selFate.has(id)) selFate.delete(id);
  else {
    if (selFate.size >= fateLimit) { showToast('⚠️ 命运已达 3 项上限，可取消一项或切换为无上限'); return; }
    selFate.add(id);
  }
  renderFates(); updatePreview();
}
function randomPowersOnly() {
  const pool = getFilteredPowers(); const src = pool.length >= 3 ? pool : POWERS;
  selPowers.clear(); [...src].sort(() => Math.random() - 0.5).slice(0, 3).forEach(x => selPowers.add(x.id));
  renderAbilities(); updatePreview(); showToast('🎲 已随机抽取 3 项生存能力与实用天赋');
}
function randomSysOnly() {
  selSystems.clear(); const pick = SYSTEMS[Math.floor(Math.random() * SYSTEMS.length)]; selSystems.add(pick.id);
  renderAbilities(); updatePreview(); showToast(`🎲 已随机抽取外挂系统：${pick.name}`);
}
function randomizeFate(useCurrentFilter) {
  selFate.clear(); const filtered = getFilteredFates(); const pool = (useCurrentFilter && filtered.length > 0) ? filtered : FATES;
  const count = Math.min(3, pool.length); [...pool].sort(() => Math.random() - 0.5).slice(0, count).forEach(f => selFate.add(f.id));
  renderFates(); updatePreview(); showToast(useCurrentFilter ? `🎲 已从当前筛选池抽取 ${count} 项命运` : `🎲 已从全宇宙 61 项命运池抽取 ${count} 项命运`);
}
function randomFullBuild() {
  selPowers.clear(); selSystems.clear(); selFate.clear();
  [...POWERS].sort(() => Math.random() - 0.5).slice(0, 3).forEach(x => selPowers.add(x.id));
  [...SYSTEMS].sort(() => Math.random() - 0.5).slice(0, 1).forEach(x => selSystems.add(x.id));
  [...FATES].sort(() => Math.random() - 0.5).slice(0, 3).forEach(f => selFate.add(f.id));
  renderAbilities(); renderFates(); updatePreview(); showToast('🎲 已随机整套开局（3 能力 + 1 系统 + 3 命运）');
}

function saveDraft() {
  try {
    const fields = {}; FIELD_IDS.forEach(id => { fields[id] = document.getElementById(id).value; });
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ fields, fateLimit, powers: [...selPowers], systems: [...selSystems], fates: [...selFate] }));
    const ds = document.getElementById('draftStatus'); if (ds) ds.textContent = '💾 草稿已自动保存';
  } catch (e) {}
}
function loadDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY) || localStorage.getItem(LEGACY_DRAFT_KEY); if (!raw) return;
    const data = JSON.parse(raw);
    if (data && data.fields) FIELD_IDS.forEach(id => { const el = document.getElementById(id); if (el && typeof data.fields[id] === 'string') el.value = data.fields[id]; });
    if (data.fateLimit === 99) { fateLimit = 99; document.getElementById('fateLimitBtn').textContent = '上限：无上限（切回3项）'; }
    const cv = parseInt(document.getElementById('customOffsetDays').value, 10); if (!isNaN(cv)) currentOffsetDays = cv;
    if (Array.isArray(data.powers)) data.powers.forEach(id => { if (POWERS.some(x => x.id === id)) selPowers.add(id); });
    if (Array.isArray(data.systems)) data.systems.forEach(id => { if (SYSTEMS.some(x => x.id === id)) selSystems.add(id); });
    if (Array.isArray(data.fates)) data.fates.forEach(id => { if (FATES.some(x => x.id === id)) selFate.add(id); });
    const ds = document.getElementById('draftStatus'); if (ds) ds.textContent = '💾 已恢复上次草稿';
  } catch (e) {}
}
function clearAll() {
  ['pLocation','pName','pAge','pGender','pRaceNote','pJob','pWealth','pLook','pPersonality','pFamily','pLove','pSocial','pSkill','pGoal','pBaseLock','pTimeNote','pScene','pBg','customSys','customFate','powerSearch','fateSearch'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  document.getElementById('pRace').value = '人类';
  document.getElementById('tierMode').value = 'auto';
  document.getElementById('timeOffsetSelect').value = '-365';
  document.getElementById('customOffsetDays').value = '-365';
  currentOffsetDays = -365; fateLimit = 3;
  document.getElementById('fateLimitBtn').textContent = '上限：3项（切无上限）';
  selPowers.clear(); selSystems.clear(); selFate.clear();
  try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
  const ds = document.getElementById('draftStatus'); if (ds) ds.textContent = '🧹 草稿已清空';
  renderEraCard(); renderAbilities(); renderFates(); updatePreview(true);
  showToast('🧹 已清空全部档案与本地草稿');
}

function updatePreview(skipSave) {
  const v = id => (document.getElementById(id)?.value || '').trim();
  const info = computeTimelineInfo(currentOffsetDays);
  const tierRec = computeTierRecommendation();
  const pList = POWERS.filter(p => selPowers.has(p.id));
  const sList = SYSTEMS.filter(s => selSystems.has(s.id));
  const allAb = [...pList, ...sList];
  const fList = FATES.filter(f => selFate.has(f.id));

  const advFilled = ADV_IDS.filter(id => v(id).length > 0).length + (v('pRace') && v('pRace') !== '人类' ? 1 : 0);
  document.getElementById('advCount').textContent = advFilled > 0 ? `已填 ${advFilled} 项` : '已填 0 项（全可选）';
  document.getElementById('computedTierText').textContent = tierRec.finalLabel;
  document.getElementById('computedTierReason').textContent = tierRec.reason;

  document.getElementById('summaryStrip').innerHTML = [
    `<span class="sum-item ok">📅 ${info.dateStr}（${info.relLabel}）</span>`,
    v('pLocation') ? `<span class="sum-item ok">📍 ${v('pLocation')}</span>` : `<span class="sum-item warn">📍 未填开局地点（建议在 STEP 1 填写）</span>`,
    v('pName') ? `<span class="sum-item ok">👤 ${v('pName')}${v('pAge') ? ' · ' + v('pAge') : ''}${v('pGender') ? ' · ' + v('pGender') : ''}</span>` : `<span class="sum-item warn">👤 未填姓名（可在 STEP 2 填写）</span>`,
    `<span class="sum-item ok">⚔️ ${tierRec.finalLabel}</span>`,
    `<span class="sum-item">✨ ${pList.length} 能力 · ${sList.length} 系统 · ${fList.length} 命运</span>`
  ].join('');

  let txt = `【末日大世界·生存档案】\n`;
  txt += `【世界观与时间轴载入】\n`;
  txt += `当前灾变模式：纯丧尸末日（P-0α两周播撒 → D+0锁死P-0β纯体液传播）\n`;
  txt += `战力评级体系：E → D → C → B → A → S → SS → SSS → UR\n`;
  txt += `全球爆发基准日（D+0）：2019年8月18日（星期日）｜P-0α冻土破土日：2019年8月4日（D-14）\n`;
  txt += `开局时间锚点：${info.dateStr}${v('pTimeNote') ? ' · ' + v('pTimeNote') : ''}（${info.relLabel}）\n`;
  txt += `对应阶段数据：${info.phase}\n`;
  txt += `当前世界状态：${info.worldState}\n`;
  txt += `年代宏观背景：${info.macroData}\n`;
  txt += `当前病毒态势：${info.virusStatus}\n`;
  txt += `重生自带标配：记忆宫殿 ＋ 末日节奏全知（内置生效：完整封存重生前历史、新闻、金融盘面与求生经验，精准掌握 2019.08.04 P-0α破土、2019.08.18 全球爆发锁死P-0β及灾后演变全节奏）\n`;

  txt += `\n【主角（你）】\n`;
  if (v('pLocation')) txt += `地点：${v('pLocation')}\n`;
  const basic = [v('pName'), v('pAge') ? (v('pAge').includes('岁') ? v('pAge') : v('pAge') + '岁') : '', v('pGender')].filter(Boolean).join('，');
  if (basic) txt += `${basic}\n`;
  if (v('pRace')) txt += `种族：${v('pRace')}\n`;
  if (v('pRaceNote')) txt += `国籍/居留补充：${v('pRaceNote')}\n`;
  if (v('pJob')) txt += `身份 / 职业：${v('pJob')}\n`;
  if (v('pWealth')) txt += `资源 / 经济 / 地位：${v('pWealth')}\n`;
  if (v('pLook')) txt += `外貌：${v('pLook')}\n`;
  if (v('pPersonality')) txt += `性格：${v('pPersonality')}\n`;
  if (v('pFamily')) txt += `家庭：${v('pFamily')}\n`;
  if (v('pLove')) txt += `感情：${v('pLove')}\n`;
  if (v('pSocial')) txt += `社交：${v('pSocial')}\n`;
  if (v('pSkill')) txt += `技能：${v('pSkill')}\n`;
  txt += `初始综合战力：${tierRec.finalLabel}${tierRec.isAuto ? (tierRec.capKey !== 'E' ? '（按所选能力/命运自动核算；成长潜力上限 ' + tierRec.capKey + '）' : '（自动核算）') : '（玩家手动指定开局段位）'}\n`;
  if (v('pGoal')) txt += `目标与追求：${v('pGoal')}\n`;
  if (v('pBaseLock')) txt += `预设据点内务与周边态势锚点：${v('pBaseLock')}\n`;
  if (v('pScene')) txt += `场景：${v('pScene')}\n`;
  if (v('pBg')) txt += `背景：${v('pBg')}\n`;

  const cSys = v('customSys');
  if (allAb.length > 0 || cSys) {
    txt += `\n【能力、天赋与系统】\n`;
    allAb.forEach((a, i) => {
      const tagStr = a.catLabel ? `${a.catLabel}·${a.rank}·${a.tag}` : `系统·${a.rank}·${a.tag}`;
      txt += `${i+1}. ${a.name}［${tagStr}］\n${a.desc}\n`;
    });
    if (cSys) txt += `${allAb.length > 0 ? (allAb.length + 1) + '. ' : ''}${cSys}\n`;
  }

  const cFate = v('customFate');
  if (fList.length > 0 || cFate) {
    const capTxt = fateLimit === 3 ? `${fList.length} / 3` : `${fList.length} 项`;
    txt += `\n【命运】（已选 ${capTxt} · 统一 E~UR 段位成长）\n`;
    fList.forEach((f, i) => {
      txt += `${i+1}. ${f.name}［${f.univLabel} · ${f.range}］\n说明：${f.intro}\n成长与代价：${f.effect}\n`;
    });
    if (cFate) txt += `自定义补充：${cFate}\n`;
  }

  document.getElementById('preview').value = txt;
  if (!skipSave) saveDraft();
}

function showToast(msg) { const t = document.getElementById('toast'); t.textContent = msg; clearTimeout(window._t); window._t = setTimeout(() => t.textContent = '', 3500); }
function selectPreview() { const el = document.getElementById('preview'); el.focus(); el.select(); try { el.setSelectionRange(0, 99999); } catch(e) {} showToast('🔍 已全选，可直接复制'); }
function copyDossier() {
  const text = document.getElementById('preview').value;
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showToast('✅ 生存档案已复制！粘贴到酒馆底部输入框发送即可开局')).catch(() => fallbackCopy());
  } else fallbackCopy();
}
function fallbackCopy() {
  const el = document.getElementById('preview'); el.focus(); el.select(); try { el.setSelectionRange(0, 99999); } catch(e) {}
  try { showToast(document.execCommand('copy') ? '✅ 生存档案已复制！请粘贴发送开局' : '⚠️ 请手动复制上方已全选的文本'); } catch (e) { showToast('⚠️ 浏览器限制自动复制，已为你全选文本，请手动复制'); }
}

const THEME_KEY = 'apoc_zombie_theme_fold8';
function applyTheme(mode) { const isPaper = mode === 'paper'; document.body.classList.toggle('theme-paper', isPaper); const btn = document.getElementById('themeBtn'); if (btn) btn.textContent = isPaper ? '🌙 切换暗夜战术底' : '☀️ 切换纸质档案底'; }
function toggleTheme() { const next = document.body.classList.contains('theme-paper') ? 'dark' : 'paper'; applyTheme(next); try { localStorage.setItem(THEME_KEY, next); } catch (e) {} }
try { if (localStorage.getItem(THEME_KEY) === 'paper') applyTheme('paper'); } catch (e) {}

loadDraft();
renderEraCard();
renderAbilities();
renderFates();
updatePreview(true);
</script>
</body>
</html>
```