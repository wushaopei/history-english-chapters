'use strict';
const KEY='english-next-chapter-v1', SCHEMA=1;
const logicLevels = ['入门', '基础', '进阶'];
function validateLogic(logic) {
  if (logic === undefined) return;
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  if (!object(logic) || (logic.completed !== undefined && !object(logic.completed))) throw Error('逻辑课进度无效');
  if (logic.selections === undefined) return;
  if (!Array.isArray(logic.selections)) throw Error('本地选句无效');
  const ids = new Set();
  for (const l of logic.selections) {
    if (!object(l) || typeof l.id !== 'string' || !/^local-[a-z0-9-]+$/i.test(l.id) || ids.has(l.id) ||
        !logicLevels.includes(l.level) || !['sentence','translation','location'].every(k=>typeof l[k]==='string' && l[k].trim()))
      throw Error('本地选句不完整');
    ids.add(l.id);
  }
}
const $=s=>document.querySelector(s), escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localDay=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const fresh=()=>({schema:SCHEMA,started:localDay(),mode:20,stories:{},words:{},events:[],seconds:{},drafts:{},lastStory:null});
let state=fresh(), loadWarning='';
try{const raw=localStorage.getItem(KEY);if(raw){const loaded=JSON.parse(raw);validate(loaded);state=loaded;}}catch{loadWarning='已有记录无法读取。请先导出备份或检查浏览器存储，暂不覆盖。';}
let storageBlocked=!!loadWarning;
function validate(s){if(!s||s.schema!==SCHEMA||!Array.isArray(s.events)||!s.stories||!s.words||!s.seconds||!s.drafts||![8,20,40].includes(s.mode))throw Error('不是有效的学习备份');for(const n of Object.values(s.seconds)){if(typeof n!=='number'||!Number.isFinite(n)||n<0)throw Error('学习时间无效');}if(s.events.length>20000)throw Error('备份过大');validateLogic(s.logic);}
function save(){if(storageBlocked)return;try{localStorage.setItem(KEY,JSON.stringify(state));}catch{storageBlocked=true;toast('浏览器无法保存，请及时导出备份。');}}
const stories=window.LEARNING_CONTENT.stories;
const {originalLessons, book} = window.LEARNING_CONTENT.logicCourse;
const logicVocabulary = new Map(originalLessons.map(l => [l.id, {
  word:l.word, meaning:l.meaning, example:l.sentence, exampleZh:l.translation
}]));
let logicLesson = null, flashOrigin = null;
const baseWords = [
  ["class","类；班级","This class handles requests.","这个类负责处理请求。"],
  ["method","方法","This method returns a user.","这个方法会返回一个用户对象。"],
  ["value","值；价值","Check the value first.","先检查这个值。"],
  ["return","返回；归还","Please return the book.","请把书还回去。"],
  ["create","创建","We create a new file.","我们创建一个新文件。"],
  ["update","更新","Please update the record.","请更新这条记录。"],
  ["request","请求","The server receives a request.","服务器收到了一个请求。"],
  ["response","响应；回答","We need a quick response.","我们需要尽快得到答复。"],
  ["error","错误","There is an error in the log.","日志中有一条错误信息。"],
  ["cause","原因；导致","What is the cause of the problem?","这个问题是什么原因造成的？"],
  ["check","检查","Check the connection.","检查一下连接。"],
  ["fix","修复","I can fix this problem.","我能解决这个问题。"],
  ["available","可用的；有空的","Are you available this afternoon?","你今天下午有空吗？"],
  ["require","需要；要求","This task requires time.","这项任务需要时间。"],
  ["include","包括","The price includes breakfast.","这个价格包含早餐。"],
  ["compare","比较","Compare the two results.","比较一下这两个结果。"],
  ["before","在……之前","Read the instructions before you start.","开始前先读一下说明。"],
  ["after","在……之后","I study after breakfast.","我吃过早饭后学习。"],
  ["because","因为","I learn English because I enjoy stories.","我学英语是因为我喜欢故事。"],
  ["although","虽然","Although I am busy, I read every day.","虽然我很忙，但我每天都阅读。"],
  ["improve","提高","Practice can improve my English.","练习可以提高我的英语水平。"],
  ["decide","决定","I decide to try again.","我决定再试一次。"],
  ["remember","记住","I remember her name.","我记得她的名字。"],
  ["explain","解释","Please explain this sentence.","请解释一下这个句子。"],
].map(([word, meaning, example, exampleZh]) => ({word, meaning, example, exampleZh}));
const wordMap=new Map();stories.forEach(s=>s.words.forEach(w=>{if(!wordMap.has(w.word))wordMap.set(w.word,w)}));baseWords.forEach(w=>{if(!wordMap.has(w.word))wordMap.set(w.word,w)});const words=[...wordMap.values()];
const resources=[
{id:'tang-video',type:'历史',level:'原声进阶 · 切段使用',title:'唐代墓俑：先看40秒',from:'Smarthistory',desc:'从人物站着、坐着、骑马等画面入手。原站有视频及带时间戳英文稿。',task:'先看0:00–0:40 → 对照文本 → 用一句话描述人物',url:'https://smarthistory.org/tomb-figurines-tang-dynasty/',note:'不是初级英语教材。先理解一个镜头，不要求整片听懂；视频播放取决于网络。'},
{id:'napoleon',type:'历史',level:'公众历史 · 分段读',title:'拿破仑：从一个年份开始',from:'Fondation Napoléon',desc:'基金会面向年轻读者的历史栏目，包含人物、图示时间线和活动。',task:'挑一个年份或人物 → 看三句 → 用英语说一个事实',url:'https://www.napoleon.org/en/young-historians/up-to-10/',note:'儿童历史不等于A1英语；遇到难句可先读本站简化短文。'},
{id:'hre',type:'历史',level:'原文偏难 · 进阶入口',title:'神罗为何不像一个统一国家？',from:'World History Encyclopedia',desc:'有图文、中文版本链接及音频入口，适合带着具体问题查阅。',task:'先读本站短文 → 原站只读首段 → 找 empire / emperor',url:'https://www.worldhistory.org/Holy_Roman_Empire/',note:'原文偏难。音频入口未验证实际播放，不承诺地区可用或无需登录。'},
{id:'tang-poetry',type:'历史',level:'原声进阶 · 短片',title:'33秒认识唐诗',from:'Columbia · Asia for Educators',desc:'唐诗介绍首段约33秒，有英文逐字稿，可反复听一个片段。',task:'先读英文稿 → 看首段 → 只模仿一句',url:'https://video.afe.easia.columbia.edu/playlist/intro-to-tang-poetry/intro/',note:'学术公众教育材料，并非英语入门课程；先抓China / Tang / poetry。'},
{id:'bc',type:'听力',level:'A1',title:'认识一位新同事',from:'British Council',desc:'短音频、英文文本和练习。熟悉的职场场景，今天就能开始。',task:'先听大意 → 看文本 → 再听 → 说一句自我介绍',url:'https://learnenglish.britishcouncil.org/free-resources/listening/a1/meeting-new-team-member',note:'公开免费材料；播放器能否使用取决于网络。'},
{id:'voa',type:'视频',level:'入门',title:'把生活英语当连续剧追',from:'VOA · Let’s Learn English',desc:'从 Anna 的新生活开始。52课有连续人物、视频和对话文字。',task:'第1集 Welcome! → 先看一遍 → 重听一个30秒片段',url:'https://learningenglish.voanews.com/a/lets-learn-english-lesson-one/3111026.html',note:'公开课程；部分视频或音频入口可能受地区/网络影响。'},
{id:'moon',type:'故事',level:'初级 · 分段读',title:'月亮是怎样变美的？',from:'Easy Stories in English',desc:'有情节的英语故事。作者标注初级，先读100词左右，保留下一段。',task:'读一小段 → 查最多3个词 → 用中文说出发生了什么',url:'https://easystoriesinenglish.com/moon/',note:'有公开正文与播客；作者分级不等于严格A1，太难可换内置短篇。'},
{id:'bc-read',type:'阅读',level:'A1',title:'从消息、便条和菜单开始',from:'British Council · Reading',desc:'每句都要查词时，先用短小的日常文字找回阅读手感。',task:'选择一篇 → 读正文 → 做1组练习',url:'https://learnenglish.britishcouncil.org/free-resources/reading/a1',note:'免费阅读及练习，另有付费课程。'},
{id:'elllo',type:'听力',level:'A1',title:'一个短对话，一次小练习',from:'ELLLO',desc:'生活对话搭配音视频、文本和小测，适合等车的几分钟。',task:'听一次 → 看文本 → 逐句跟读3句',url:'https://elllo.org/english/grammar/index-level1.htm',note:'免费课库；选Level 1，从短对话开始。'},
{id:'easy',type:'视频',level:'初级起步',title:'慢一点的真实英语',from:'Easy English',desc:'先找 Super Easy / Slow Easy English，再尝试街头采访。',task:'看1～3分钟 → 打开英文字幕 → 模仿一句',url:'https://www.easyenglish.video/',note:'公开视频有英文字幕；部分互动材料收费，视频依赖YouTube连通。'},
{id:'java',type:'技术',level:'熟悉主题 · 辅助阅读',title:'用英语重新认识变量',from:'dev.java · 官方教程',desc:'概念你已经会了。现在只读一段英文，找到描述概念的句型。',task:'读一段，不超过5行 → 提取一个表达 → 自己换词造句',url:'https://dev.java/learn/language/constructs/basics/variables/',note:'官方技术文档，无音频，也不是A1教材。'},
{id:'docker',type:'技术',level:'熟悉主题 · 辅助阅读',title:'What is Docker?',from:'Docker · 官方文档',desc:'从熟悉的容器概念入手，理解 create、run、share 等动词。',task:'找 Containers 小节 → 读两三句 → 用英语解释一句',url:'https://docs.docker.com/get-started/docker-overview/',note:'免费原文；每周两三小段即可。'},
{id:'stories-next',type:'故事',level:'A2–B1 · 后续进阶',title:'下一阶段的短篇故事',from:'British Council · Story Zone',desc:'科幻、犯罪和奇幻短篇。等初级故事读得顺了，再进入这里。',task:'挑感兴趣的题材 → 读一段 → 预测接下来会发生什么',url:'https://learnenglish.britishcouncil.org/free-resources/general/story-zone/a2-b1',note:'有正文、练习和下载材料；不保证提供原生音频。'}
];
let page='home', current=null, filter='全部', answers={}, flashQueue=[], flashIndex=0, revealed=false, wordAnswered=false;
const roundReview = new Map();
let tick=Date.now(), activeLearning=false, toastTimer;
function toast(m){$('#toast').textContent=m;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),4500);}
function log(type,data={}){state.events.push({type,date:localDay(),at:new Date().toISOString(),...data});save();}
function flushTime(){const now=Date.now(),elapsed=(now-tick)/1000;tick=now;if(activeLearning&&!document.hidden){const n=Math.min(20,elapsed);state.seconds[localDay()]=(state.seconds[localDay()]||0)+n;save();}}
setInterval(flushTime,15000);document.addEventListener('visibilitychange',()=>{if(document.hidden){flushTime();if(window.speechSynthesis)window.speechSynthesis.cancel();}tick=Date.now()});window.addEventListener('pagehide',flushTime);
function practiceWords() {
  const available = new Map(wordMap);
  for (const w of logicVocabulary.values()) {
    if (state.words[w.word] && !available.has(w.word)) available.set(w.word, w);
  }
  return [...available.values()];
}
function dueWords(){return practiceWords().filter(w=>!state.words[w.word]||state.words[w.word].due<=localDay());}
function recentEvents(){const d=new Date();d.setDate(d.getDate()-6);return state.events.filter(e=>e.date>=localDay(d));}
function todayMinutes(){return Math.round((state.seconds[localDay()]||0)/60)}
function nextStory(){return stories.find(s=>!state.stories[s.id]?.completed)||stories[0];}
function topLine(){return `<div class="topline"><span>${new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric',weekday:'long'})} · 每次回来，都算新的开始</span><span class="avatar">N</span></div>`;}
function setPage(p){flushTime();page=p;activeLearning=false;if(window.speechSynthesis)window.speechSynthesis.cancel();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.page===p));$('#dueBadge').textContent=dueWords().length;render();window.scrollTo(0,0);}
function render(){
  document.body.classList.remove('focus-mode');
  const main=$('#main');
  main.innerHTML=topLine()+({home:home,stories:storyList,logic:logicShelf,logicReader:logicReader,words:wordHome,library:library,journey:journey,reader:reader,flash:flash}[page]||home)();
  if (page === 'logicReader') {
    document.querySelector('nav [data-page="logic"]').classList.add('active');
    main.querySelector('h1').focus({preventScroll:true});
  }
  // Give each new card a keyboard entry point, including after advancing with →.
  if (page === 'flash') main.querySelector('[data-action="revealWord"], [data-action="retryRound"]')?.focus({preventScroll:true});
  if(page==='home'){
    main.querySelector('h1').textContent='下一章，会发生什么？';
    const intro=main.querySelector('.intro .muted');
    if(!recentEvents().some(e=>e.type==='difficulty'&&e.value==='hard'))intro.textContent='拿破仑、神罗、汉唐：先读一个你想知道的历史问题，不用先决定学多久。';
    main.querySelector('.hero .eyebrow').textContent='YOUR NEXT READ · 历史英语试读';
    main.querySelector('.grid3 .card p').textContent='从历史里遇见 army、city、power，在句子中理解，再用自己的话说一次。';
    main.querySelector('.grid3 .card .card-foot span:last-child').textContent='历史 + 日常 + Java';
    main.querySelector('.section-top h2').textContent='读完以后，想做哪一件？';
    main.querySelector('.section-top .tiny').textContent='这些是可选练习，不是待办清单';
    const plan=main.querySelector('.mode-card');
    const details=document.createElement('details');details.className='optional-plan';
    const summary=document.createElement('summary');summary.textContent='想安排一段完整练习？展开建议';
    details.append(summary);plan.before(details);details.append(plan);
  }
  if(page==='stories'){
    main.querySelector('h1').textContent='你想先读哪段历史？';
    main.querySelector('.intro .muted').textContent='8篇原创简化历史短文，附史实来源、译文和练习。可自由选篇，不必按顺序解锁。';
  }
  if(page==='reader'){
    const focus=document.createElement('button');focus.textContent='进入专注阅读';
    focus.addEventListener('click',()=>{const on=document.body.classList.toggle('focus-mode');focus.textContent=on?'退出专注 · 做小测':'进入专注阅读';});
    main.querySelector('.toolbar').append(focus);
    main.querySelector('.reader-head .ribbon').textContent=current.tag+' · 简化历史读物';
    const paper=main.querySelector('.reading-paper');
    if(current.sourceUrl){const note=document.createElement('p');note.className='tiny source-note';const link=document.createElement('a');link.href=current.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent='史实参考：'+current.sourceTitle+' ↗';note.append(link,document.createTextNode(' · 英文为原创简化改写，非史料逐字翻译。'));paper.append(note);}
    const interest=document.createElement('section');interest.className='card interest-card';interest.style.marginTop='20px';
    interest.innerHTML='<h3>这个题材，还想继续吗？</h3><p>兴趣和难度分开反馈，方便下一次调整。</p><div class="row"></div>';
    for(const [value,label] of [['more','还想看'],['neutral','一般'],['change','换个题材']]){const btn=document.createElement('button');btn.className='secondary';btn.textContent=label;btn.addEventListener('click',()=>{log('interest',{id:current.id,title:current.title,value});toast('已记录兴趣反馈，会一起放进学习报告。');});interest.querySelector('.row').append(btn);}
    main.querySelector('.reader').append(interest);
  }
  if(page==='library'){
    main.querySelector('h1').textContent='追历史，也可以追英语。';
    main.querySelector('.intro .muted').textContent='历史原站通常偏难：先选一个问题、看一小段；想练基础时再切换生活材料。';
    const historyFilter=document.createElement('button');historyFilter.textContent='历史';historyFilter.dataset.filter='历史';historyFilter.classList.toggle('active',filter==='历史');main.querySelector('.filters').append(historyFilter);
  }
  if(page==='journey'){
    const plan=main.querySelector('.plan');
    plan.previousElementSibling.textContent='先验证动力，再调整学习量';
    plan.innerHTML='<div><b>先试一周</b><p>每次打开只选一个感兴趣的历史问题。读不懂就用译文或分句听；无聊就换题材，不以学满时长为标准。</p></div><div><b>每次只留一点</b><p>读完可选：回答两题、记三个词，或说一句。不要把所有按钮都当成作业。</p></div><div><b>一周后调整</b><p>看哪些篇你想继续、哪些难度太高。把报告发给教练，分别调整兴趣与语言难度。</p></div><div><b>保留考试线</b><p>兴趣阅读之外，早晨留一段固定练习用于基础语法、阅读和写作。按个人目标逐步加入专项训练，实际考试日期与题型以学校通知为准。</p></div>';
    plan.nextElementSibling.textContent='两小时是可用空间，不是每天必须完成的指标。历史词汇也不能替代考试的通用词汇与专项训练。';
  }
}
function home(){const s=nextStory(),done=Object.values(state.stories).filter(s=>s.completed).length;const weak=recentEvents().filter(e=>e.type==='difficulty'&&e.value==='hard').length;return `<div class="intro"><div class="eyebrow">A SMALL STEP, A NEW CHAPTER</div><h1>今天，给英语一点时间。</h1><p class="muted">${weak>=2?'最近几次有点吃力。今天先听一段、看译文、学3个词，慢一点也很好。':'打开下一段故事。从熟悉的生活和代码，走进英语。'}</p></div><section class="hero"><div class="hero-copy"><div class="eyebrow">YOUR NEXT READ · 原创英语连载</div><h2>${escapeHTML(s.title)}</h2><p>${escapeHTML(s.summary)}</p><div class="row"><button class="primary" data-read="${s.id}">${done?'继续下一章':'开始第一章'} <span aria-hidden="true">→</span></button><span class="tiny" style="color:#bcd0c1">约5分钟 · 含译文与朗读</span></div></div><div class="hero-art" aria-hidden="true"><div class="orbit"></div><div class="book"></div><div class="art-tag">read a little. live a little.</div></div></section><section class="mode-card"><div><strong>今天想用多久？</strong><p class="muted">按精力选。完成一小段，也会留下记录。</p></div><div class="modes">${[8,20,40].map(n=>`<button data-mode="${n}" class="${state.mode===n?'selected':''}"><b>${n} 分钟</b><small>${{8:'随手学一点',20:'忙碌日常',40:'我的早晨'}[n]}</small></button>`).join('')}</div></section><div class="section-top"><h2>今天只做这三件小事</h2><span class="tiny">${{8:'3分钟读 + 3分钟复习 + 2分钟输出',20:'8分钟听读 + 7分钟复习 + 5分钟输出',40:'15分钟听读 + 10分钟复习 + 15分钟输出'}[state.mode]}</span></div><div class="grid3"><article class="card"><div class="icon">Aa</div><h3>让单词回到句子里</h3><p>request 不只是一个变量名。今天用它说出一个完整的请求。</p><button class="secondary" data-action="startFlash">开始8词练习 →</button><div class="card-foot"><span>${dueWords().length} 词待学 / 待复习</span><span>Java + 日常英语</span></div></article><article class="card"><div class="icon">▷</div><h3>听懂一段小故事</h3><p>先听、再看英文。点句子可朗读，卡住时展开中文帮助。</p><button class="secondary" data-read="${s.id}">进入故事 →</button><div class="card-foot"><span>可调语速</span><span>两个理解问题</span></div></article><article class="card"><div class="icon">“</div><h3>留下一句自己的英语</h3><p>用英语描述一次小问题，或者今天的生活。先说得出来。</p><button class="secondary" data-action="output">写一句，再读出来 →</button><div class="card-foot"><span>自动保存</span><span>随报告交给教练</span></div></article></div><div class="bottom-grid"><section class="card"><div class="mini-progress"><div><h3>你的这一章，正在发生</h3><span class="tiny">累计完成 ${done} / ${stories.length} 篇 · 今日站内练习</span></div><div class="metric">${todayMinutes()}<small>分钟</small></div></div><div class="track"><span style="width:${Math.min(100,todayMinutes()/state.mode*100)}%"></span></div><p class="tiny" style="margin:12px 0 0">中断不会清空成果。今天回来，就继续向前。</p></section><section class="card"><p class="quote">“A little progress is still progress.”</p><p class="tiny">小小的进步，也算进步。</p><button class="text-btn" data-page="library">想像追小说一样读英语？去选材料 ↗</button></section></div>`;}
function storyList(){return `<div class="intro"><div class="eyebrow">THE NEXT CHAPTER</div><h1>像读连载一样，学英语。</h1><p class="muted">8篇原创练习短篇。每篇约5分钟，生活和开发交替出现；词汇按需复现。</p></div><div class="story-grid">${stories.map((s,i)=>`<article class="card story-card"><span class="chapter-no">${String(i+1).padStart(2,'0')}</span><div class="content"><span class="ribbon">${escapeHTML(s.tag)}</span><h3>${escapeHTML(s.englishTitle)}</h3><strong>${escapeHTML(s.title)}</strong><p>${escapeHTML(s.summary)}</p><div class="row"><button class="secondary" data-read="${s.id}">${state.stories[s.id]?.completed?'再读一遍':'开始听读'} →</button>${state.stories[s.id]?.completed?'<span class="badge-done">✓ 已完成</span>':'<span class="tiny">含译文 · 5个重点词</span>'}</div></div></article>`).join('')}</div>`;}
function openStory(id){const s=stories.find(s=>s.id===id);if(!s)return;current=s;state.lastStory=id;answers={};save();setPage('reader');activeLearning=true;tick=Date.now();}
function reader(){const s=current||nextStory();current=s;return `<div class="reader"><button class="text-btn" data-page="stories">← 返回连载</button><div class="reader-head"><span class="ribbon">${escapeHTML(s.tag)} · 原创练习</span><h1>${escapeHTML(s.englishTitle)}</h1><p class="muted">${escapeHTML(s.title)} · 点击英文句子可单句朗读</p></div><div class="toolbar"><button data-action="playStory">▷ 朗读全文</button><button data-action="stopAudio">Ⅱ 停止</button><label class="tiny">语速 <select id="rate" aria-label="朗读速度"><option value="0.8">0.8 ×</option><option value="1">1.0 ×</option><option value="0.65">0.65 ×</option></select></label><button data-action="translation">中 / 英文辅助</button></div><p class="tiny" style="margin-top:12px">朗读使用设备英文语音，音质与可用性取决于浏览器。可先用页面文字学习。</p><div class="reading-paper"><div class="english">${s.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g).map((t,i)=>`<span data-sentence="${i}">${escapeHTML(t.trim())}</span> `).join('')}</div><p class="translation" id="translation" hidden>${escapeHTML(s.translation)}</p></div><div class="section-top"><h2>把5个词带走</h2><span class="tiny">点击收藏到练习场</span></div><div class="word-chips">${s.words.map(w=>`<button data-add-word="${escapeHTML(w.word)}">${escapeHTML(w.word)}<span>${escapeHTML(w.meaning)}</span></button>`).join('')}</div><section class="card" style="margin-top:24px"><h3>剧情，听懂了吗？</h3><p>读完再答，错了可以回原文找证据。</p>${s.quiz.map((q,i)=>`<div class="question"><p>${i+1}. ${escapeHTML(q.question)}</p><div class="options">${q.options.map((o,j)=>`<button data-question="${i}" data-answer="${j}">${String.fromCharCode(65+j)}. ${escapeHTML(o)}</button>`).join('')}</div></div>`).join('')}<button class="primary" data-action="submitQuiz">检查答案</button><div id="quizFeedback" aria-live="polite"></div></section><section class="card speak-box" id="outputBox"><span class="ribbon">开口 · 写一句自己的话</span><h3 style="margin-top:15px">${escapeHTML(s.speakPrompt)}</h3><details><summary class="tiny">需要一点提示？看示例</summary><p>${escapeHTML(s.speakExample)}</p></details><textarea id="draft" rows="3" placeholder="先写一句，读出声。不会的词可以先夹中文。">${escapeHTML(state.drafts[s.id]||'')}</textarea><button class="secondary" data-action="saveDraft">保存这句英语</button><p class="tiny">这一步保存你的原话，未接入自动批改。生成报告后可交给教练。</p></section><section class="card" style="margin-top:20px"><h3>这一篇，感觉怎么样？</h3><div class="row"><button class="secondary" data-difficulty="easy">轻松读懂</button><button class="secondary" data-difficulty="okay">有点挑战</button><button class="secondary" data-difficulty="hard">需要更简单</button></div><div id="difficultyFeedback" class="feedback"></div><button class="text-btn" data-action="nextStory" style="margin-top:15px">下一章 →</button></section></div>`;}
function listenExampleButton(example, onCard = false) {
  const shortcut = onCard ? ' aria-keyshortcuts="Space" title="按空格从头朗读例句"' : '';
  return `<button type="button" class="text-btn" data-speak-example="${escapeHTML(example)}"${shortcut}>▷ 听例句${onCard ? ' <kbd>空格</kbd>' : ''}</button>`;
}
function localSelections() {
  return [...(state.logic?.selections || [])].sort((a,b) => logicLevels.indexOf(a.level) - logicLevels.indexOf(b.level));
}
function logicShelf() {
  const completed = state.logic?.completed || {};
  const local = localSelections();
  function lessonRows(lessons) {
    return lessons.map((l,i) => `<button class="lesson-row" data-logic-open="${escapeHTML(l.id)}">
      <span><small>${i+1} · ${escapeHTML(l.level)}</small><strong>${escapeHTML(l.title || l.sentence)}</strong></span>
      <span>${completed[l.id] ? '已学 ✓' : '学习 →'}</span></button>`).join('');
  }
  return `<div class="intro"><h1>逻辑选句课</h1><p class="muted">一次读懂一句，再用一个问题检验自己的理解。</p></div>
    <section class="card logic-panel"><h2>原创入门 · 从一张地图说起</h2>
      <p class="muted">已学 ${originalLessons.filter(l=>completed[l.id]).length} / ${originalLessons.length} 句</p>
      ${lessonRows(originalLessons)}</section>
    <section class="card logic-panel"><h2>我的书中选句</h2><p>${escapeHTML(book)}</p>
      ${local.length ? lessonRows(local) : '<p class="muted">尚未录入书中原句。</p>'}
      <details><summary>录入一句 · 仅存本机浏览器</summary>
      <form id="logicSelectionForm">
        <label>书中英文原句<textarea name="sentence" rows="3" required maxlength="1500" lang="en"></textarea></label>
        <label>页码或章节<input name="location" required maxlength="100" placeholder="例如：第 1 章"></label>
        <label>中文释义<textarea name="translation" rows="2" required maxlength="1500"></textarea></label>
        <label>难度<select name="level">${logicLevels.map(v=>`<option>${v}</option>`).join('')}</select></label>
        <button class="secondary">保存到我的选句</button>
      </form></details></section>`;
}
function openLogic(id) {
  const selected = [...originalLessons, ...localSelections()].find(l=>l.id===id);
  if (!selected) return;
  logicLesson = selected;
  setPage('logicReader');
  activeLearning = true;
}
function logicReturnButton() {
  return `<button class="secondary" data-logic-open="${escapeHTML(flashOrigin)}">返回当前选句</button>`;
}
function logicReader() {
  const l = logicLesson;
  const original = originalLessons.includes(l);
  const group = original ? originalLessons : localSelections();
  const next = group[group.findIndex(item=>item.id===l.id)+1];
  return `<button class="text-btn" data-page="logic">← 返回逻辑选句课</button>
    <article class="card logic-panel"><p class="ribbon">${original ? '本站原创例句' : '本人录入的书中选句'} · ${escapeHTML(l.level)}</p>
      <h1 tabindex="-1">${escapeHTML(l.title || '读懂这一句')}</h1>
      ${original ? '' : `<p class="tiny">${escapeHTML(book)} · ${escapeHTML(l.location)}</p>`}
      <p class="logic-sentence" lang="en">${escapeHTML(l.sentence)}</p>${listenExampleButton(l.sentence)}
      <details><summary>查看中文释义${original ? '与句型' : ''}</summary><p>${escapeHTML(l.translation)}</p>
      ${original ? `<p>${escapeHTML(l.note)}</p>` : ''}</details>
      ${original ? `<button class="secondary" data-logic-spell>练拼写 · ${escapeHTML(l.word)}</button>` : ''}
    </article><section class="card logic-panel"><h2>${original ? '读懂了吗？' : '试着复述'}</h2>
      ${original ? `<p>${escapeHTML(l.quiz.question)}</p><div class="logic-options">${l.quiz.options.map((v,i)=>`<button class="secondary" data-logic-answer="${i}">${escapeHTML(v)}</button>`).join('')}</div>`
      : '<p>先用中文说出句意，再展开上方释义核对，最后跟读一遍英文。</p><button class="secondary" data-logic-done>我已核对并跟读</button>'}
      <p id="logicFeedback" role="status">${state.logic?.completed?.[l.id] ? '已完成，可再次练习。' : ''}</p>
      ${next ? `<button class="primary" data-logic-open="${escapeHTML(next.id)}">学下一句 →</button>` : '<button class="primary" data-page="logic">回到课程</button>'}
    </section>`;
}
function completeLogic() {
  state.logic ??= {};
  state.logic.completed ??= {};
  if (!state.logic.completed[logicLesson.id]) {
    state.logic.completed[logicLesson.id] = localDay();
    log('logic', {id:logicLesson.id});
  }
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'logicSelectionForm') return;
  e.preventDefault();
  const data = new FormData(e.target);
  const values = Object.fromEntries([...data].map(([k,v])=>[k,v.trim()]));
  if (!values.sentence || !values.translation || !values.location) return toast('请填写英文、释义和页码或章节。');
  state.logic ??= {};
  state.logic.selections ??= [];
  state.logic.selections.push({...values, id:'local-'+crypto.randomUUID()});
  save();
  render();
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.logicOpen) return openLogic(b.dataset.logicOpen);
  if (page !== 'logicReader') return;
  if (b.hasAttribute('data-logic-spell')) return beginRound([logicVocabulary.get(logicLesson.id)], logicLesson.id);
  if (b.hasAttribute('data-logic-done')) {
    completeLogic();
    $('#logicFeedback').textContent = '已完成这句跟读。';
  }
  if (b.hasAttribute('data-logic-answer')) {
    const q = logicLesson.quiz;
    const correct = Number(b.dataset.logicAnswer) === q.answer;
    if (correct) completeLogic();
    $('#logicFeedback').textContent = (correct ? '✓ 答对了。' : '再试一次。') + q.explanation;
  }
});
function reviewBookWords() {
  return practiceWords().filter(({word}) => {
    const record = state.words[word];
    return record?.correct === false || (Array.isArray(record?.reviewReasons) && record.reviewReasons.length > 0);
  }).sort((a, b) => (state.words[a.word].reviewedAt || 0) - (state.words[b.word].reviewedAt || 0));
}
function reviewBook() {
  const pending = reviewBookWords();
  return `<section class="card review-book" aria-labelledby="reviewBookTitle">
    <h2 id="reviewBookTitle">错词本</h2>
    ${pending.length ? `<details><summary>查看待练单词（${pending.length}）</summary>
      <ul class="review-list">${pending.map(w => `<li><strong lang="en">${escapeHTML(w.word)}</strong> · ${escapeHTML(w.meaning)}</li>`).join('')}</ul></details>
      <button class="primary" data-action="practiceReviewBook">练错词（${Math.min(pending.length, 8)} 词） →</button>`
    : '<p class="muted">目前没有待练的错词。拼错、用过提示或查看过答案的词会自动存到这里。</p>'}
  </section>`;
}
function wordHome(){return `<div class="intro"><div class="eyebrow">WORDS YOU CAN USE</div><h1>熟悉的单词，新的用法。</h1><p class="muted">开发词汇连接生活英语。先回忆，再翻卡、听发音，最后凭记忆拼写。</p></div><section class="mode-card"><div><strong>${dueWords().length} 个词等待相遇</strong><p>每轮最多8词。优先复习到期词，其次学习新词。</p></div><button class="primary" data-action="startFlash">开始这一轮 →</button></section>${reviewBook()}<section class="card" style="margin-top:24px"><div class="table-wrap"><table><thead><tr><th>单词</th><th>含义</th><th>一个真实句子</th><th>下次复习</th></tr></thead><tbody>${practiceWords().map(w=>`<tr><td><button class="text-btn" data-speak-word="${escapeHTML(w.word)}">${escapeHTML(w.word)} ▷</button></td><td>${escapeHTML(w.meaning)}</td><td><span lang="en">${escapeHTML(w.example)}</span><span class="example-zh">${escapeHTML(w.exampleZh)}</span>${listenExampleButton(w.example)}</td><td>${escapeHTML(state.words[w.word]?.due||'尚未开始')}</td></tr>`).join('')}</tbody></table></div></section><p class="tiny">复习采用简单规则：答错次日再见；掌握后间隔1、3、7、14天。它是练习安排，不代表考试能力评级。</p>`;}
function startFlash() {
  const all = dueWords();
  beginRound(all.filter(w=>state.words[w.word]).concat(all.filter(w=>!state.words[w.word])).slice(0,8));
}
function beginRound(queue, origin = null) {
  flashOrigin = origin;
  flashQueue = queue;
  flashIndex = 0;
  revealed = false;
  wordAnswered = false;
  roundReview.clear();
  setPage('flash');
  activeLearning = queue.length > 0;
  tick = Date.now();
}
function flagForReview(reason) {
  const word = flashQueue[flashIndex];
  if (!roundReview.has(word)) roundReview.set(word, new Set());
  roundReview.get(word).add(reason);
  const record = state.words[word.word] ??= {level:0, due:localDay(), last:null};
  const reasons = Array.isArray(record.reviewReasons) ? record.reviewReasons : [];
  if (!reasons.includes(reason)) {
    record.reviewReasons = [...reasons, reason];
    save();
  }
}
function roundSummary() {
  const count = roundReview.size;
  const message = flashQueue.length ? '本轮所有词都已独立拼对。' : '到期词已练完，可以去读下一章。';
  return `<section class="flash"><h2>这一小步，完成了。</h2>
    ${count ? `<h3>本轮再练 · ${count} 个词</h3>
      <ul class="review-list">${Array.from(roundReview, ([w, reasons]) =>
        `<li><strong lang="en">${escapeHTML(w.word)}</strong> · ${escapeHTML(w.meaning)}
          <small>${[...reasons].join(' · ')}</small></li>`).join('')}</ul>
      <p class="muted">这些词已加入错词本，下次也可以接着练。</p>
      <button class="primary" data-action="retryRound" aria-keyshortcuts="Enter">只再练这 ${count} 个词 <kbd>↵</kbd></button>`
    : `<p class="muted">${message}</p>`}
    <div class="row">${flashOrigin ? logicReturnButton() : ''}<button class="secondary" data-page="home">回到今天</button>
    <button class="secondary" data-page="stories">读下一章</button></div></section>`;
}
function flash() {
  const w = flashQueue[flashIndex];
  if (!w) return roundSummary();
  return `${flashOrigin ? logicReturnButton() : '<button class="text-btn" data-page="words">← 返回练习场</button>'}
    <div class="flash">
      <div class="meta-line"><span>回忆 → 翻卡 → 拼写</span><span>${flashIndex+1} / ${flashQueue.length}</span></div>
      <div class="track"><span style="width:${flashIndex/flashQueue.length*100}%"></span></div>
      <div class="word-slot">
        <h2 id="flashWord">${escapeHTML(w.word)}</h2>
        <input id="spelling" aria-label="输入英文单词" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="done" placeholder="输入英文" hidden>
      </div>
      <button class="text-btn" data-speak-word="${escapeHTML(w.word)}">▷ 听发音</button>
      <p id="flashPrompt" class="muted">按空格听单词，按回车翻开释义。</p>
      <button class="secondary" data-action="revealWord" aria-keyshortcuts="Enter">翻开释义和例句 <kbd>↵</kbd></button>
      <div id="wordDetail" hidden>
        <p class="meaning">${escapeHTML(w.meaning)}</p>
        <p class="example" id="wordExample" lang="en">${escapeHTML(w.example)}</p>
        <p class="example-zh">${escapeHTML(w.exampleZh)}</p>
        <div>${listenExampleButton(w.example, true)}</div>
        <button class="primary" data-action="spellWord" aria-keyshortcuts="Enter">开始拼写 <kbd>↵</kbd></button>
        <div id="spellControls" hidden><div class="row">
          <button class="primary" data-action="checkWord">检查拼写</button>
          <button class="secondary" data-action="hintWord" aria-keyshortcuts="ArrowDown" title="在拼写框中按 ↓ 提示一个字母">提示一个字母 <kbd>↓</kbd></button>
          <button class="text-btn" data-action="skipWord" aria-keyshortcuts="ArrowUp" title="在拼写框中按 ↑ 查看答案">查看答案 <kbd>↑</kbd></button>
        </div></div>
        <div id="wordFeedback" role="status"></div>
        <button class="primary" data-action="nextWord" aria-keyshortcuts="ArrowRight" title="按键盘 → 继续" hidden>${flashIndex+1===flashQueue.length?'完成这一轮':'下一个词'} →</button>
      </div>
    </div>`;
}

// Some examples use a different form of the word printed on the card.
const exampleForms = new Map([
  ['direction','directions'], ['rule','ruled'], ['develop','developed'],
  ['give up','gave up'], ['keep','kept'], ['structure','structures'],
  ['culture','cultures'], ['require','requires'], ['include','includes']
]);
function maskedExample({word, example}) {
  const forms = [word, exampleForms.get(word)].filter(Boolean);
  const alternatives = forms.map(form => form.replace(/[^a-zA-Z0-9 ]/g, char => '\\' + char));
  return example.replace(new RegExp('\\b(?:' + alternatives.join('|') + ')\\b', 'gi'), '_____');
}
let firstMiss = null;
function spell() {
  const w = flashQueue[flashIndex];
  firstMiss = null;
  $('#flashWord').hidden = true;
  $('#wordExample').textContent = maskedExample(w);
  $('#flashPrompt').textContent = '看释义和例句，输入英文后按回车。';
  $('[data-action="spellWord"]').hidden = true;
  $('#spellControls').hidden = false;
  const input = $('#spelling');
  input.hidden = false;
  input.focus({preventScroll:true});
}

function sharedPrefix(answer, target) {
  let i = 0;
  while (i < answer.length && answer[i] === target[i]) i++;
  return i;
}

function hintWord() {
  const input = $('#spelling');
  const target = flashQueue[flashIndex].word;
  const attempt = input.value.trimStart().toLowerCase();
  const i = sharedPrefix(attempt, target);
  if (i < target.length) {
    flagForReview('用过提示');
    firstMiss ??= attempt;
    // Include a phrase separator with the next letter.
    const next = target[i] === ' ' ? i + 2 : i + 1;
    input.value = target.slice(0, next);
    $('#wordFeedback').textContent = '已补一个字母，接着拼吧。';
  }
  input.focus({preventScroll:true});
  input.setSelectionRange(input.value.length, input.value.length);
}

function checkWord(showAnswer = false) {
  if (wordAnswered) return;
  const w = flashQueue[flashIndex];
  const input = $('#spelling');
  const answer = input.value.trim().toLowerCase();
  if (!showAnswer && answer !== w.word.toLowerCase()) {
    if (answer) {
      firstMiss ??= answer;
      flagForReview('拼错过');
    }
    const i = sharedPrefix(input.value.toLowerCase(), w.word.toLowerCase());
    $('#wordFeedback').textContent = answer
      ? `再试一次，从第 ${i+1} 个位置检查。`
      : '先输入英文，或点「提示一个字母」。';
    input.focus({preventScroll:true});
    input.setSelectionRange(i, i + 1);
    return;
  }

  wordAnswered = true;
  if (showAnswer) flagForReview('看过答案');
  const correct = !showAnswer && firstMiss === null;
  const oldLevel = state.words[w.word]?.level || 0;
  const level = correct ? Math.min(oldLevel + 1, 4) : 0;
  const due = new Date();
  due.setDate(due.getDate() + [1,1,3,7,14][level]);
  const nextRecord = {level, due:localDay(due), last:localDay(), correct};
  if (!correct) {
    nextRecord.reviewReasons = state.words[w.word].reviewReasons;
    nextRecord.reviewedAt = Date.now();
  }
  state.words[w.word] = nextRecord;
  log('word', {word:w.word, correct, answer:firstMiss ?? answer});
  input.hidden = true;
  $('#flashWord').hidden = false;
  $('#wordExample').textContent = w.example;
  $('#spellControls').hidden = true;
  $('#flashPrompt').textContent = '再读一遍完整例句。';
  $('#wordFeedback').textContent = showAnswer ? '已显示答案，明天再练一次。'
    : correct ? '✓ 拼写正确。' : '✓ 已拼对，明天再巩固一次。';
  $('[data-action="nextWord"]').hidden = false;
}
function library(){return `<div class="intro"><div class="eyebrow">READ SOMETHING. HEAR SOMETHING.</div><h1>把刷小说的时间，留一点给英语。</h1><p class="muted">从30分钟开始，拆成三次10分钟。熟悉之后再增加，内容有趣才走得远。</p></div><div class="filters">${['全部','故事','听力','视频','阅读','技术'].map(t=>`<button data-filter="${t}" class="${filter===t?'active':''}">${t}</button>`).join('')}</div><div class="grid3">${resources.filter(r=>filter==='全部'||r.type===filter).map(r=>`<article class="card resource"><span class="resource-top">${r.from}</span><h3>${r.title}</h3><span class="ribbon">${r.level}</span><p>${r.desc}</p><p><strong>怎么用</strong><br>${r.task}</p><a href="${r.url}" target="_blank" rel="noopener noreferrer">打开原站材料 ↗</a><div class="row" style="margin-top:12px"><button class="text-btn" data-record-resource="${r.id}">学完后，记录一次</button></div><div class="note">${r.note}</div></article>`).join('')}</div><div class="section-top"><h2>值得搭配的开源工具</h2></div><div class="grid3"><article class="card resource"><span class="ribbon">拼写 · 无需模型API</span><h3>Qwerty Learner</h3><p>程序员词库、发音、默写反馈。笔记本上每天练几分钟，复习后自己造一句话。</p><a href="https://qwerty.kaiyi.cool/" target="_blank" rel="noopener noreferrer">打开练习 ↗</a><br><a href="https://github.com/RealKai42/qwerty-learner" target="_blank" rel="noopener noreferrer">GitHub · GPL-3.0 ↗</a></article><article class="card resource"><span class="ribbon">视听 · AI辅助</span><h3>Enjoy</h3><p>逐句循环、跟读录音、听写与反馈。先试网页版，AI服务有额度及付费限制。</p><a href="https://enjoy.bot/" target="_blank" rel="noopener noreferrer">打开官方入口 ↗</a><br><a href="https://github.com/ZuodaoTech/everyone-can-use-english" target="_blank" rel="noopener noreferrer">GitHub · 注意新旧版本差异 ↗</a></article><article class="card resource"><span class="ribbon">电子书 · 阅读</span><h3>Readest</h3><p>划词、译文、朗读和阅读进度。以后读分级故事或自己的电子书时使用，部分服务有配额。</p><a href="https://readest.com/" target="_blank" rel="noopener noreferrer">打开官网 ↗</a><br><a href="https://github.com/readest/readest" target="_blank" rel="noopener noreferrer">GitHub · AGPL-3.0 ↗</a></article></div><p class="tiny" style="margin-top:18px">资源核对日期：2026-10-23。各站点内容保留在原站，未复制其音视频；链接存在不代表当前网络一定能播放。</p>`;}
function journey(){const events=recentEvents(),done=Object.values(state.stories).filter(s=>s.completed).length;const wordEvents=events.filter(e=>e.type==='word');const accuracy=wordEvents.length?Math.round(wordEvents.filter(e=>e.correct).length/wordEvents.length*100)+'%':'—';const learnedDays=new Set(state.events.filter(e=>['word','story','output','resource','logic'].includes(e.type)).map(e=>e.date));const week=new Date();week.setDate(week.getDate()-6);const minutes=Math.round(Object.entries(state.seconds).filter(([d])=>d>=localDay(week)).reduce((a,[,v])=>a+v,0)/60);return `<div class="intro"><div class="eyebrow">YOUR JOURNEY</div><h1>回来过的每一天，都留下痕迹。</h1><p class="muted">从你第一次学习开始积累。以前的计划无需补交，按现在的精力重新出发。</p></div><div class="grid3"><div class="card"><span class="tiny">近7天站内练习</span><div class="metric">${minutes}<small>分钟</small></div></div><div class="card"><span class="tiny">累计完成的故事</span><div class="metric">${done}<small>篇</small></div></div><div class="card"><span class="tiny">近7天拼写正确率</span><div class="metric">${accuracy}</div></div></div><section class="card" style="margin-top:20px"><h3>最近28天</h3><div class="heatmap">${Array.from({length:28},(_,i)=>{const d=new Date();d.setDate(d.getDate()-27+i);const date=localDay(d);return `<span class="${learnedDays.has(date)?'hit':''} ${i===27?'today':''}" title="${date} ${learnedDays.has(date)?'有学习记录':'暂无记录'}"></span>`}).join('')}</div><p class="tiny">有练习、输出或材料记录的日期显示绿色。后台页面不累计时间；外站时长单独记为自报。</p></section><section class="card" style="margin-top:20px"><h3>重启后的四周节奏</h3><div class="plan"><div><b>第1周 · 回来</b><p>早晨20～40分钟。碎片时间3次×10分钟：一段故事、重听同段、一小段生活视频。</p></div><div><b>第2周 · 连起来</b><p>早晨恢复40分钟；碎片时间45～60分钟。故事里遇到的词进入次日练习，每天最多新记5～8词。</p></div><div><b>第3～4周 · 稳住</b><p>碎片时间可逐渐用到60～90分钟，以兴趣听读为主。每周两三次技术短文，每周一次陌生材料小测。</p></div><div><b>之后 · 双目标</b><p>基础与听说继续；基础稳定后增加阅读、翻译和写作，再加入专项训练。考试日期以学校通知为准。</p></div></div><p class="tiny" style="margin-top:16px">学习时间可弹性使用。加班日也可只做8分钟，不堆积补课。</p></section><section class="card report-box" style="margin-top:20px"><div><h3>让教练看到真实的你</h3><p class="muted">复制自动整理的报告，发回当前对话。包含错词、阅读得分、原句和难度反馈。</p></div><button class="primary" data-action="report">生成学习报告 ↗</button></section><section class="card" style="margin-top:20px"><h3>数据与设备</h3><p class="muted">本版记录保存在当前浏览器，没有云同步或后台AI批改。换手机、换浏览器前可导出备份，再导入同一份数据。导入会替换当前设备的记录。</p><div class="row"><button class="secondary" data-action="export">导出 JSON 备份</button><button class="secondary" data-action="import">导入备份</button><input id="importFile" type="file" accept="application/json,.json" hidden></div></section>`;}
function makeReport(){flushTime();const ev=recentEvents(),w=ev.filter(e=>e.type==='word'),wrong=[...new Set(w.filter(e=>!e.correct).map(e=>e.word))],reads=ev.filter(e=>e.type==='story'),outputs=Object.entries(state.drafts).filter(([,v])=>v?.trim()).map(([id,v])=>`${stories.find(s=>s.id===id)?.title||id}：${v}`);const d=new Date();d.setDate(d.getDate()-6);const mins=Math.round(Object.entries(state.seconds).filter(([k])=>k>=localDay(d)).reduce((a,[,v])=>a+v,0)/60);return `英语下一章 · 学习报告\n日期：${localDay()}\n近7天站内练习：${mins}分钟（可见练习页面计时）\n词汇练习：${w.length}次；正确${w.filter(x=>x.correct).length}次\n需复习词：${wrong.join('、')||'暂无'}\n本周阅读作答：${reads.map(e=>`${stories.find(s=>s.id===e.id)?.title||e.id} ${e.score}/${e.total}`).join('；')||'暂无'}\n难度反馈：${ev.filter(e=>e.type==='difficulty').map(e=>({easy:'轻松',okay:'有点挑战',hard:'需要更简单'}[e.value])).join('、')||'暂无'}\n外站学习（自报）：${ev.filter(e=>e.type==='resource').map(e=>`${e.title} ${e.minutes}分钟`).join('；')||'暂无'}\n我的英文输出：\n${outputs.join('\n')||'暂无'}\n\n请按这些结果批改，给我下一次具体任务，并调整词汇/材料难度。\n我今天的精力（补充）：\n最希望解决的问题（补充）：`;}
function showReport(){const interest=recentEvents().filter(e=>e.type==='interest').map(e=>`${e.title}：${{more:'还想看',neutral:'一般',change:'换个题材'}[e.value]}`);$('#reportText').value=makeReport()+'\n近7天完成逻辑选句：'+recentEvents().filter(e=>e.type==='logic').length+' 句'+'\n题材兴趣反馈：'+(interest.join('；')||'暂无');$('#reportDialog').showModal();}
function speak(text){if(!('speechSynthesis'in window)){toast('此浏览器没有朗读功能，可以使用材料库的原站音频。');return;}const voices=window.speechSynthesis.getVoices();const english=voices.find(v=>v.lang.startsWith('en'));if(voices.length&&!english){toast('设备未安装英文语音，请使用材料库原站音频。');return;}window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=Number($('#rate')?.value||0.8);if(english)u.voice=english;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))toast('朗读未能播放，可换浏览器或使用原站音频。');};window.speechSynthesis.speak(u);}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const a=b.dataset.action;if(b.dataset.page){setPage(b.dataset.page);return;}if(b.dataset.mode){state.mode=Number(b.dataset.mode);save();render();return;}if(b.dataset.read){openStory(b.dataset.read);return;}if(b.dataset.filter){filter=b.dataset.filter;render();return;}if(b.dataset.question!==undefined){answers[b.dataset.question]=Number(b.dataset.answer);b.parentElement.querySelectorAll('button').forEach(x=>x.classList.remove('chosen'));b.classList.add('chosen');return;}const speechText=b.dataset.speakExample||b.dataset.speakWord;if(speechText){speak(speechText);return;}if(b.dataset.addWord){const name=b.dataset.addWord;if(!state.words[name])state.words[name]={level:0,due:localDay(),last:null};save();toast(`已收藏 ${name}，会进入词汇练习。`);return;}if(b.dataset.difficulty){log('difficulty',{id:current.id,value:b.dataset.difficulty});$('#difficultyFeedback').textContent=b.dataset.difficulty==='hard'?'下一次先看中文辅助、分句听读，只学3个关键词。报告里会保留这条反馈。':b.dataset.difficulty==='easy'?'可以继续下一篇，也可以试着不看译文复述一句。':'保持现在难度，再听一次熟悉的段落即可。';return;}if(b.dataset.recordResource){const r=resources.find(r=>r.id===b.dataset.recordResource);const m=prompt('这次实际学了几分钟？（1～120，记录为自报时长）','10');if(m===null)return;const n=Number(m);if(!Number.isFinite(n)||n<1||n>120){toast('请输入1～120之间的分钟数。');return;}log('resource',{id:r.id,title:r.title,minutes:n});toast('已记录这次外站学习。');return;}switch(a){case'practiceReviewBook':beginRound(reviewBookWords().slice(0,8));break;case'startFlash':startFlash();break;case'retryRound':beginRound([...roundReview.keys()], flashOrigin);break;case'output':openStory(state.lastStory||nextStory().id);$('#outputBox').scrollIntoView({behavior:'smooth'});$('#draft').focus();break;case'playStory':speak(current.text);break;case'stopAudio':window.speechSynthesis?.cancel();break;case'translation':$('#translation').hidden=!$('#translation').hidden;break;case'submitQuiz':{if(Object.keys(answers).length<current.quiz.length){toast('先为每个问题选一个答案。');break;}const score=current.quiz.filter((q,i)=>answers[i]===q.answer).length;const first=!state.stories[current.id]?.completed;state.stories[current.id]={completed:true,score,total:current.quiz.length,date:localDay()};log('story',{id:current.id,score,total:current.quiz.length,first});$('#quizFeedback').innerHTML=`<div class="completed-banner">答对 ${score} / ${current.quiz.length}。${score===current.quiz.length?'读懂这段了！试着再说一句。':'回原文找一找，再听一遍。'}</div>`+current.quiz.map((q,i)=>`<p class="feedback">${i+1}. ${answers[i]===q.answer?'✓':'↺'} ${escapeHTML(q.explanation)}</p>`).join('');break;}case'saveDraft':{const v=$('#draft').value.trim();if(!v){toast('先写一句话，再保存。');break;}state.drafts[current.id]=v;log('output',{id:current.id});toast('已保存。可以读出声，然后生成报告。');break;}case'nextStory':{const i=stories.findIndex(s=>s.id===current.id);openStory(stories[(i+1)%stories.length].id);break;}case'revealWord':revealed=true;$('#flashPrompt').textContent='按空格听例句，按回车开始拼写。';$('#wordDetail').hidden=false;b.hidden=true;$('[data-action="spellWord"]').focus({preventScroll:true});break;case'spellWord':spell();break;case'hintWord':hintWord();break;case'checkWord':checkWord();break;case'skipWord':checkWord(true);break;case'nextWord':window.speechSynthesis?.cancel();flashIndex++;revealed=false;wordAnswered=false;render();if(flashIndex>=flashQueue.length){flushTime();activeLearning=false;}break;case'report':showReport();break;case'closeReport':$('#reportDialog').close();break;case'copyReport':{try{await navigator.clipboard.writeText($('#reportText').value);toast('已复制，粘贴到当前对话即可。');}catch{$('#reportText').focus();$('#reportText').select();toast('请复制已选中的报告文字。');}break;}case'export':{flushTime();const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`英语下一章-${localDay()}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);break;}case'import':$('#importFile').click();break;}});
document.addEventListener('click',e=>{const t=e.target.closest('[data-sentence]');if(t&&current){const sentences=current.text.match(/[^.!?]+[.!?]+|[^.!?]+$/g);speak(sentences[Number(t.dataset.sentence)]);}});
document.addEventListener('input',e=>{if(e.target.id==='draft'&&current){state.drafts[current.id]=e.target.value;save();}});
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.isComposing || document.querySelector('dialog[open]')) return;
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && page === 'flash' && !wordAnswered &&
      e.target.id === 'spelling' && !e.target.hidden &&
      !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    if (e.repeat) return;
    if (e.key === 'ArrowUp') checkWord(true);
    else hintWord();
    return;
  }
  if (e.key === ' ' && page === 'flash') {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.isContentEditable ||
        e.target.closest('input, textarea, select, a')) return;
    const detail = $('#wordDetail');
    if (!detail || (e.target !== document.body && !e.target.closest('.flash'))) return;
    e.preventDefault();
    if (!e.repeat) {
      const audioButton = detail.hidden ? $('.flash [data-speak-word]') : detail.querySelector('[data-speak-example]');
      audioButton.click();
    }
    return;
  }
  if (page === 'flash' && e.key === 'Enter') {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) {
      e.preventDefault();
      return;
    }
    // A click on card text may leave focus on the page. Keep tabbed buttons native.
    if (e.target === document.body && $('[data-action="retryRound"]')) {
      e.preventDefault();
      $('[data-action="retryRound"]').click();
      return;
    }
    if (!wordAnswered && e.target === document.body && $('#spelling')?.hidden) {
      const action = revealed ? 'spellWord' : 'revealWord';
      e.preventDefault();
      document.querySelector(`.flash [data-action="${action}"]`)?.click();
      return;
    }
  }
  if (e.key === 'Enter' && e.target.id === 'spelling') {
    e.preventDefault();
    checkWord();
    return;
  }
  if (e.key !== 'ArrowRight' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat) return;
  if (page !== 'flash' || !wordAnswered || e.target.isContentEditable ||
      e.target.closest('input:not([hidden]), textarea, select')) return;
  const next = document.querySelector('.flash [data-action="nextWord"]:not([hidden])');
  if (next) {
    e.preventDefault();
    next.click();
  }
});
document.addEventListener('change',async e=>{if(e.target.id!=='importFile')return;const f=e.target.files[0];if(!f)return;if(f.size>2*1024*1024){toast('文件太大，请选择本应用导出的JSON备份。');return;}try{const imported=JSON.parse(await f.text());validate(imported);if(!confirm('导入会替换此浏览器的学习记录。建议先导出当前备份，确定继续吗？'))return;state=imported;storageBlocked=false;save();render();toast('备份已导入。');}catch{toast('导入失败：请选择本应用导出的有效备份。');}});
setPage('home');if(loadWarning)toast(loadWarning);
