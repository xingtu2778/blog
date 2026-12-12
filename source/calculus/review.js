
'use strict';
const reviewDialog=get('reviewDialog');
const instruction=get('reviewPrompt').querySelector('textarea');
get('review').onclick=()=>{
 if(gesture||!answer().strokes.length)return;
 get('reviewTopic').textContent=`1.${1+Math.floor(current/6)} · 第 ${1+current%6} 题 · ${kinds[current%6]}`;
 get('reviewPreview').src=reviewImage();
 get('exportReview').hidden=false;
 get('reviewPrompt').hidden=true;
 reviewDialog.showModal();
 reviewDialog.scrollTop=0;
};
get('exportReview').onclick=()=>{
 const nonce=Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('');
 const id=`${current+1}-${nonce}`;
 const link=document.createElement('a');
 link.href=get('reviewPreview').src;
 link.download=`calculus-${id}.png`;
 link.click();
 instruction.value=`请用 calculus-ink 的 read_calculus_submission 工具批改提交 ${id}。先复述识别到的答案，再判断对错，指出首个错误并给出提示。看不清的地方请先向我确认。`;
 get('exportReview').hidden=true;
 get('reviewPrompt').hidden=false;
 get('reviewStatus').textContent='确认图片已下载，再把指令发到同一台电脑上的 Codex 对话。';
 get('copyReview').scrollIntoView({block:'nearest'});
};
get('copyReview').onclick=async()=>{
 try{
  await navigator.clipboard.writeText(instruction.value);
  get('reviewStatus').textContent='已复制。请粘贴到本机 Codex 对话中发送。';
 }catch{
  instruction.select();
  get('reviewStatus').textContent='请手动复制选中的指令。';
 }
};
reviewDialog.onclose=()=>{
 get('reviewPreview').removeAttribute('src');
 instruction.value='';
};

