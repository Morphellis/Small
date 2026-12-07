import {escapeHtml} from '../../../app/html';
import type {Scope} from '../../../app/scope';
import {trainingGoal} from '../training';

export function trainingGoalHtml(testId:string,scale:string,t:number):string {
  const goal=trainingGoal(testId,scale,t);
  if(!goal)return '';
  const path=goal.kind==='success'?'<path d="m5 12 4 4L19 6"/>':goal.kind==='error'?'<path d="m6 6 12 12M18 6 6 18"/>':'<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v4m0 3v.5"/>';
  return `<button type="button" class="scale-goal ${goal.kind}" aria-label="${escapeHtml(goal.label)}" title="${escapeHtml(goal.label)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg></button>`;
}

/** A shared, non-modal explanation usable without hover. */
export function bindTrainingGoals(root:HTMLElement,scope:Scope):void {
  const tip=document.createElement('div');
  tip.className='goal-explanation';tip.id='goal-explanation';
  tip.setAttribute('popover','auto');tip.setAttribute('role','region');
  tip.setAttribute('aria-label','Пояснение отметки');
  const text=document.createElement('p'),close=document.createElement('button');
  close.type='button';close.textContent='Закрыть';
  tip.append(text,close);root.append(tip);
  let trigger:HTMLButtonElement|null=null;
  const hide=(focus=false)=>{
    tip.hidePopover();trigger?.setAttribute('aria-expanded','false');
    if(focus&&trigger?.isConnected)trigger.focus();
  };
  scope.on(root,'click',e=>{
    const button=(e.target as Element).closest<HTMLButtonElement>('button.scale-goal');
    if(!button)return;
    if(trigger===button&&tip.matches(':popover-open')){hide(true);return;}
    hide();trigger=button;text.textContent=button.getAttribute('aria-label');
    button.setAttribute('aria-controls',tip.id);button.setAttribute('aria-expanded','true');
    tip.showPopover();
    const r=button.getBoundingClientRect(),v=window.visualViewport;
    const left=v?.offsetLeft??0,top=v?.offsetTop??0,w=v?.width??innerWidth,h=v?.height??innerHeight;
    tip.style.maxWidth=Math.max(0,w-24)+'px';tip.style.maxHeight=Math.max(0,h-24)+'px';
    const box=tip.getBoundingClientRect();
    tip.style.left=Math.max(left+12,Math.min(r.right-box.width,left+w-box.width-12))+'px';
    tip.style.top=Math.max(top+12,Math.min(r.bottom+8,top+h-box.height-12))+'px';
    close.focus({preventScroll:true});
  });
  scope.on(close,'click',()=>hide(true));
  scope.on(tip,'keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();hide(true);}});
  scope.on(tip,'toggle',()=>{if(!tip.matches(':popover-open'))trigger?.setAttribute('aria-expanded','false');});
  scope.on(window,'resize',()=>hide());
  const observer=new MutationObserver(()=>{if(trigger&&!trigger.isConnected)hide();});
  observer.observe(root,{childList:true,subtree:true});
  scope.add(()=>{observer.disconnect();tip.remove();});
}
