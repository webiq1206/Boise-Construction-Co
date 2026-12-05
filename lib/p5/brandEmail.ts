import {embeddedSchedule,estimatePostscript} from './leadSchedule.ts';
/**
 * Brand-owned. What this site adds to the document estimator customer emails.
 * The shared estimateEmail.ts and intakeEmail.ts read it; the type must match p5-home-co lib/p5/brandEmail.ts.
 */
export interface BrandEmailBlock {html:string;text:string}
export interface BrandEmail {
  greeting?:(firstName:string)=>string;
  estimateAction?:(input:{link:string;accent:string})=>BrandEmailBlock|null;
  estimatePostscript?:(input:{color:string})=>BrandEmailBlock|null;
  requestSchedule?:(input:{accent:string})=>BrandEmailBlock|null;
}

const escape=(value:string)=>value.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
export const BRAND_EMAIL:BrandEmail={
  greeting:first=>`Hey ${first},`,
  // The schedule block leads; the saved-estimate link follows it (leadSchedule.ts owns the words).
  estimateAction:({link,accent})=>{
    const schedule=embeddedSchedule({kind:'estimate',intent:'walkthrough',accent});
    const button=link?`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;margin:0 0 18px"><tr><td align="center"><a href="${escape(link)}" style="display:inline-block;padding:13px 24px;border-radius:6px;background:${accent};color:#FFFFFF;font-size:15px;font-weight:700;text-decoration:none">View or update your estimate online</a></td></tr></table>`:'';
    return {html:schedule.html+button,text:link?`${schedule.text}\n\nView or update your estimate online: ${link}`:schedule.text};
  },
  // The family P.S. closes the message.
  estimatePostscript:({color})=>estimatePostscript(color?{color}:{}),
  requestSchedule:({accent})=>embeddedSchedule({kind:'request',intent:'walkthrough',accent}),
};
