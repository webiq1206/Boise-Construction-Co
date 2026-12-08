import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {captureTouch,sanitizeAttribution,DENIED_CONSENT,attributionEvidence,appendAttributionEvidence} from '../lib/leadAttribution.ts';
import {consentBootstrap} from '../lib/consentBootstrap.ts';
import {googleTagBootstrap} from '../lib/analyticsBootstrap.ts';
import {buildP5IntakePayload} from '../server/services/p5IntakeBridge.ts';
import {buildConsultationTeamNotes} from '../server/services/consultationTeamNotes.ts';
import {intakeProjectReview} from '../lib/p5/intakeProjectReview.ts';
import {intakeDeliveryEnvelope} from '../lib/p5/intakeDeliveryPayload.ts';
import {emptyIntakeDetails,type IntakeSnapshot} from '../lib/p5/intakeContract.ts';
import {routeIntake} from '../lib/p5/intakePolicy.ts';
import {GOOGLE_ADS_ESTIMATOR_LABEL,GOOGLE_ADS_LEAD_LABEL,trackGoogleAdsLeadConversion} from '../lib/googleAdsConversion.ts';
import {resolvePropertyProfile} from '../shared/propertyProfile.ts';
const granted={analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'denied'} as const;
const touch=captureTouch('https://boiseconstruction.co/estimate/scope?gclid=fixture-click&utm_campaign=homes&campaignid=123&email=private@example.invalid#secret','https://google.com/search?q=private');
const evidence={version:1,consent:granted,first:touch,latest:touch};
test('ad evidence retains allowed IDs and strips arbitrary URL data',()=>{
 const clean=sanitizeAttribution(evidence)!;
 assert.equal(clean.first.clickIds.gclid,'fixture-click');
 assert.equal(clean.first.campaign.campaignid,'123');
 assert.equal(clean.first.referrer,'https://google.com');
 assert.equal(clean.first.landing,'https://boiseconstruction.co/estimate/scope');
 assert.doesNotMatch(JSON.stringify(clean),/private|secret/);
 assert.equal(clean.trust,'browser_reported');
});
test('unknown or revoked consent never forwards campaign or click identifiers',()=>{
 const clean=sanitizeAttribution({...evidence,consent:DENIED_CONSENT})!;
 assert.deepEqual(clean.first.clickIds,{});
 assert.deepEqual(clean.first.campaign,{});
 assert.equal(clean.first.evidence,'referral');
});
test('organic and direct visitors are not classified as Google Ads',()=>{
 assert.equal(captureTouch('https://boiseconstruction.co/','https://google.com/search').evidence,'referral');
 assert.equal(captureTouch('https://boiseconstruction.co/','').evidence,'direct');
 assert.equal(sanitizeAttribution({bad:true}),undefined);
 assert.equal(attributionEvidence({bad:true}),'');
});
test('optional tracking never displaces existing CRM scope notes',()=>{
 const long='a'.repeat(19900);
 assert.equal(appendAttributionEvidence(long,evidence),long);
 assert.match(appendAttributionEvidence('Original scope',evidence),/^Original scope\n\nAcquisition evidence/);
});
test('acquisition metadata is not a company or customer property address',()=>{
 assert.equal(resolvePropertyProfile({_leadAttribution:evidence} as any),null);
 const property={formattedAddress:'Fixture property',_leadAttribution:evidence};
 assert.equal(resolvePropertyProfile(property as any)?.formattedAddress,'Fixture property');
});
test('consent defaults precede vendor config and standard updates are observed',()=>{
 const events:string[]=[];const window:any={dispatchEvent:(e:any)=>events.push(e.type)};
 vm.runInNewContext(consentBootstrap(),{window,CustomEvent:class{constructor(public type:string){}}});
 assert.equal(window.dataLayer[0][0],'consent');
 assert.equal(window.dataLayer[0][1],'default');
 assert.equal(window.p5Consent.ad_storage,'denied');
 assert.equal(window.p5Consent.analytics_storage,'denied');
 window.gtag('consent','update',{...granted,ad_storage:'denied'});
 assert.equal(window.p5Consent.ad_storage,'denied');
 window.p5UpdateConsent({ad_storage:'granted'});
 assert.equal(window.p5Consent.ad_storage,'granted');
 assert.equal(events.length,3);
});
test('CRM evidence stays in existing strict keyed review contract, not a second lead',()=>{
 const s:IntakeSnapshot={schema:1,projectId:'construction:fixture',draftId:'12345678-1234-4234-8234-123456789abc',originSite:'construction',currentSite:'construction',revision:1,contextVersion:0,savedAt:new Date().toISOString(),
 contact:{name:'Fixture',email:'fixture@example.invalid',phone:'',preferredContact:'email'},details:emptyIntakeDetails(),scope:{text:'Fixture scope',answers:{service:'new-construction'},extraction:null,uploads:[]},routing:routeIntake('construction','new-construction'),unresolved:[]};
 const envelope=intakeDeliveryEnvelope(s,'crm','a'.repeat(64)),p=intakeProjectReview(envelope);
 assert.deepEqual(p.request.details.transcript,s.details.transcript,'No tracking data in customer conversation');
 const input={name:'Fixture',email:'fixture@example.invalid',inquiryKey:s.draftId,submissionKind:'initial' as const,attribution:evidence};
 const body=buildP5IntakePayload(input);
 assert.equal(body.gclid,'fixture-click');
 assert.equal(body.utm_campaign,'homes');
 assert.equal(body.fbclid,undefined);
 assert.deepEqual(buildP5IntakePayload(input),body);
 assert.equal(buildP5IntakePayload({...input,attribution:{...evidence,consent:DENIED_CONSENT}}).gclid,undefined);
 const fb=captureTouch('https://boiseconstruction.co/?fbclid=case_Mock123','');
 const social=buildP5IntakePayload({...input,attribution:{...evidence,latest:fb}});
 assert.equal(social.fbclid,'case_Mock123');
 assert.equal(social.gclid,undefined);
 assert.equal(fb.evidence,'meta_click_id');
 assert.equal(p.externalLeadId,envelope.leadKey);
 assert.equal(s.details.transcript.length,0,'Customer conversation is untouched');
 assert.deepEqual(intakeProjectReview(envelope),p,'Retry uses identical payload');
});
test('Meta attribution is labeled internally without exposing the click ID',()=>{
 const touch=captureTouch('https://boiseconstruction.co/?fbclid=fixture-meta-click','');
 const attribution=sanitizeAttribution({version:1,consent:{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'},first:touch,latest:touch});
 const notes=buildConsultationTeamNotes({attribution});
 assert.ok(notes.includes('How they found us (browser reported): Meta click'));
 assert.equal(notes.some(line=>line.includes('fixture-meta-click')),false);
});
test('website call config requires consent and uses only Google-issued callback values',()=>{
 const callbacks:Record<string,Function[]>={};const queued:any[]=[];
 const window:any={location:{hostname:'boiseconstruction.co',pathname:'/'},p5Consent:{...DENIED_CONSENT},dataLayer:queued,addEventListener:(n:string,f:Function)=>(callbacks[n]??=[]).push(f)};
 const document={getElementById:()=>null,createElement:()=>({}),head:{appendChild:()=>{}}};
 vm.runInNewContext(googleTagBootstrap({hostname:'boiseconstruction.co',measurementId:'G-TEST',adsId:'AW-TEST',phoneNumber:'(208) 477-1169',phoneConversionLabel:'CALL'}),{window,document,navigator:{},sessionStorage:{getItem:()=>null,setItem:()=>{}}});
 assert.equal(queued.filter(x=>x[1]==='AW-TEST/CALL').length,0);
 window.p5Consent=granted;callbacks['p5:consent'].forEach(f=>f());
 const config=queued.find(x=>x[1]==='AW-TEST/CALL')[2];
 assert.equal(config.phone_conversion_number,'(208) 477-1169');
 assert.equal(typeof config.phone_conversion_callback,'function');
 assert.equal(queued.filter(x=>x[0]==='event'&&x[1]==='conversion').length,0);
});
test('accepted lead conversion ID deduplicates repeated callbacks and sessions',()=>{
 const events:unknown[][]=[];const storage=new Map();
 const prior=(globalThis as any).window;
 (globalThis as any).window={p5Consent:granted,gtag:(...args:unknown[])=>events.push(args),sessionStorage:{getItem:(k:string)=>storage.get(k),setItem:(k:string,v:string)=>storage.set(k,v)}};
 try{
  assert.equal(trackGoogleAdsLeadConversion({},'inquiry:fixture-attribution'),true);
  assert.equal(trackGoogleAdsLeadConversion({},'inquiry:fixture-attribution'),false);
  assert.equal(events.length,1);
  assert.equal((events[0][2] as any).send_to,GOOGLE_ADS_LEAD_LABEL);
  assert.equal((events[0][2] as any).transaction_id,'inquiry:fixture-attribution');
 }finally{(globalThis as any).window=prior;}
});
function adsWindow(events:unknown[][],storage:Map<string,string>){
 return {p5Consent:granted,gtag:(...args:unknown[])=>{if(args[1]==='conversion')events.push(args);},sessionStorage:{getItem:(k:string)=>storage.get(k)??null,setItem:(k:string,v:string)=>storage.set(k,v)}};
}
function sendTo(events:unknown[][]){return events.map(event=>(event[2] as {send_to:string}).send_to);}
test('estimator finishes fire the estimator label and the form label once',()=>{
 const events:unknown[][]=[];const storage=new Map();
 const prior=(globalThis as any).window;
 (globalThis as any).window=adsWindow(events,storage);
 try{
  assert.equal(trackGoogleAdsLeadConversion({service:'new-construction'},'estimator:fixture'),true);
  assert.equal(trackGoogleAdsLeadConversion({},'intake:fixture-attribution'),true);
  assert.deepEqual(sendTo(events),[GOOGLE_ADS_ESTIMATOR_LABEL,GOOGLE_ADS_LEAD_LABEL,GOOGLE_ADS_ESTIMATOR_LABEL,GOOGLE_ADS_LEAD_LABEL]);
  assert.equal((events[0][2] as any).transaction_id,'estimator:fixture');
  assert.equal((events[1][2] as any).transaction_id,'estimator:fixture');
  assert.equal((events[2][2] as any).transaction_id,'intake:fixture-attribution');
  assert.equal((events[3][2] as any).transaction_id,'intake:fixture-attribution');
 }finally{(globalThis as any).window=prior;}
});
test('a repeated estimator finish fires nothing',()=>{
 const events:unknown[][]=[];const storage=new Map();
 const prior=(globalThis as any).window;
 (globalThis as any).window=adsWindow(events,storage);
 try{
  assert.equal(trackGoogleAdsLeadConversion({},'intake:fixture-repeat'),true);
  assert.equal(events.length,2);
  assert.equal(trackGoogleAdsLeadConversion({},'intake:fixture-repeat'),false);
  assert.equal(events.length,2);
 }finally{(globalThis as any).window=prior;}
});
test('acceptedLead false fires the estimator label only',()=>{
 const events:unknown[][]=[];const storage=new Map();
 const prior=(globalThis as any).window;
 (globalThis as any).window=adsWindow(events,storage);
 try{
  assert.equal(trackGoogleAdsLeadConversion({acceptedLead:false},'estimator:fixture-declined'),true);
  assert.deepEqual(sendTo(events),[GOOGLE_ADS_ESTIMATOR_LABEL]);
  assert.equal((events[0][2] as any).transaction_id,'estimator:fixture-declined');
 }finally{(globalThis as any).window=prior;}
});
test('conv_ keys fire the form label only',()=>{
 const events:unknown[][]=[];const storage=new Map();
 const prior=(globalThis as any).window;
 (globalThis as any).window=adsWindow(events,storage);
 try{
  assert.equal(trackGoogleAdsLeadConversion({},'conv_fixture'),true);
  assert.equal(trackGoogleAdsLeadConversion({},'conv_fixture'),false);
  assert.deepEqual(sendTo(events),[GOOGLE_ADS_LEAD_LABEL]);
  assert.equal((events[0][2] as any).transaction_id,'conv_fixture');
 }finally{(globalThis as any).window=prior;}
});

test('a declined visit neither dispatches nor claims a conversion',()=>{
 const events: unknown[][]=[];const storage=new Map<string,string>();
 const prior=(globalThis as any).window;
 (globalThis as any).window={...adsWindow(events,storage),p5Consent:DENIED_CONSENT};
 try{
  assert.equal(trackGoogleAdsLeadConversion({},'inquiry:no-ad-consent'),false);
  assert.equal(storage.size,0);assert.equal(events.length,0);
 }finally{(globalThis as any).window=prior;}
});
