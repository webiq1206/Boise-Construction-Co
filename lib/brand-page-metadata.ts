import type {Metadata} from 'next';
import {ESTIMATOR_BRAND as brand} from './p5/brand.ts';

/** Branded sharing previews are the owner's preference. Product/article schema
 * retains its real subject image. Neither favicon nor preview display is guaranteed. */
export const BRAND_PAGE_IMAGE=`https://${brand.domain}/brand/page-preview.png`;
export const BRAND_SEARCH_ICON=`https://${brand.domain}/brand/search-icon-96.png`;
type Copy={title:string;description:string};
const COPY:Record<string,Record<string,Copy>>={
 // Construction keeps no copy here: its route metadata (lib/page-metadata.ts and
 // each route's own metadata export) is the single source for titles and
 // descriptions, so an edit lands where the author expects it.
 construction:{
  "/services/custom-home-builder":{title:"Custom Homes in the Treasure Valley",description:"Compare custom home plans, site costs and construction budgets in Boise and the Treasure Valley. See what to ask a builder before choosing a lot."},
  "/areas/caldwell":{title:"Custom Home Builder in Caldwell, ID",description:"Custom home builder in Caldwell, ID for build-on-your-lot homes and major residential builds. See an instant estimate and get a written scope to start."},
  "/areas/meridian":{title:"Meridian Custom Home Builder",description:"Plan a custom home in Meridian, Idaho. Explore design options, compare building on your lot with choosing a new site and request a project estimate."},
  "/services/energy-efficient-homes":{title:"Energy-Efficient Homes in Boise",description:"Plan an energy-efficient home in Boise. Compare insulation, window placement and heating and cooling choices with your builder before setting a budget."}},
 remodeling:{
  '/':{title:'Remodeling Contractor in Boise, ID',description:'Plan a kitchen, bathroom or whole-home remodel in Boise and the Treasure Valley. Explore design-build services, project scopes and budget guidance.'},
  '/services':{title:'Kitchen, Bath & Home Remodeling',description:'Explore kitchen, bathroom and whole-home remodeling, additions and ADUs in Boise and the Treasure Valley. See the scope of our design-build services.'},
  '/about':{title:'About Our Boise Remodeling Team',description:'Learn how Boise Remodeling Co plans and manages Treasure Valley renovations, including project scopes, design decisions, communication and construction.'},
  '/contact':{title:'Contact Our Boise Remodeling Team',description:'Discuss your kitchen, bathroom or whole-home renovation with Boise Remodeling Co. Call our team or request a consultation for your Treasure Valley project.'}},
 handyman:{
  '/':{title:'Handyman & Home Repairs in Boise, ID',description:'Get help with repairs, installations and home maintenance in Boise and the Treasure Valley. Describe your project or send a repair list for an estimate.'},
  '/services':{title:'Handyman Repair & Installation Services',description:'Explore drywall repair, painting, carpentry, mounting and maintenance services in Boise and the Treasure Valley. Send your repair list to our local team.'},
  '/about':{title:'About Our Boise Handyman Team',description:'Learn how Boise Handyman Co handles Treasure Valley home repairs and installations, with clear project scopes, scheduling and attention to small jobs.'},
  '/contact':{title:'Contact a Boise Handyman',description:'Contact Boise Handyman Co about your repair list, installation or maintenance project. Call our team or send your scope for a Treasure Valley estimate.'}},
 cabinet:{
  '/':{title:'Kitchen Cabinets & Vanities in Boise',description:'Explore kitchen cabinets, bathroom vanities and built-in storage for Boise and the Treasure Valley. Review finishes, design options and installation.'},
  '/about':{title:'About Our Boise Cabinet Team',description:'Learn how Boise Cabinet Co helps Treasure Valley homeowners and contractors with cabinet layouts, finish selections, supply and installation planning.'},
  '/contact':{title:'Contact Our Boise Cabinet Team',description:'Discuss cabinet layouts, finishes, supply or installation with Boise Cabinet Co. Call our team or request help with your Treasure Valley cabinet project.'},
  '/resources':{title:'Cabinet Planning Worksheets & Guides',description:'Plan your cabinetry with budget worksheets, kitchen and bath checklists, and local permit guidance from Boise Cabinet Co in Idaho’s Treasure Valley.'}},
 p5:{
  '/':{title:'Boise Home Construction, Remodeling & Repairs',description:'Find the P5 Home Co team for new construction, remodeling, home repairs or cabinets in Boise and the Treasure Valley. Compare services and plan your project.'},
  '/quote':{title:'Get a Home Project Estimate in Boise',description:'Describe your remodel, new home, cabinet or repair project and attach plans or a scope. Start your Treasure Valley estimate with the right P5 Home Co team.'},
  '/sitemap':{title:'P5 Home Co Pages & Company Directory',description:'Find P5 Home Co pages, project estimate forms and links to our Boise construction, remodeling, handyman and cabinet companies in Idaho’s Treasure Valley.'}}
};
function titleText(meta:Metadata):string{
 const value=meta.title;
 return typeof value==='string'?value:value&&'absolute' in value?value.absolute||brand.name:value&&'default' in value?value.default||brand.name:brand.name;
}
function pagePath(meta:Metadata,hint?:string):string{
 const canonical=meta.alternates?.canonical;
 const value=typeof canonical==='string'?canonical:canonical instanceof URL?canonical.toString():canonical&&typeof canonical==='object'&&'url' in canonical?String(canonical.url):'';
 if(value){try{return new URL(value,`https://${brand.domain}`).pathname.replace(/\/$/,'')||'/';}catch{}}
 return hint&&!hint.includes('[')&&hint!=='__layout__'?(hint.replace(/\/$/,'')||'/'):'';
}
/** Used only when a route supplies no description of its own (not-found states). */
const FALLBACK_DESCRIPTION:Record<string,string>={
 construction:'Boise Construction Co, a P5 Home Co company, designs and builds custom and semi-custom homes in Boise and the Treasure Valley with a line-item budget.',
};
export function withBrandPageMetadata(meta:Metadata,routeHint?:string):Metadata{
 const override=routeHint==='__layout__'?undefined:COPY[brand.id]?.[pagePath(meta,routeHint)];
 const original=titleText(meta);
 const title=override?`${override.title} | ${brand.name}`:original.includes(brand.name)?original:`${original} | ${brand.name}`;
 const description=override?.description||meta.description||(routeHint==='__layout__'?undefined:FALLBACK_DESCRIPTION[brand.id])||undefined;
 // Keep preview cards on the public page URL even for campaign and calculator variants.
 const stablePath=routeHint==="__layout__"?"":pagePath(meta,routeHint);
 const shareUrl=stablePath.startsWith("/")&&!stablePath.startsWith("//")&&!/[?#\\[\]]/.test(stablePath)
   ?new URL(stablePath, "https://"+brand.domain).href:undefined;
 const image={url:BRAND_PAGE_IMAGE,width:1200,height:630,alt:`${brand.name} brand seal`};
 const originUrl='https://'+brand.domain+'/';
 const icons:Metadata['icons']=routeHint==='__layout__'?{
  icon:[
   {url:BRAND_SEARCH_ICON+'?v=p5-white-1',sizes:'96x96',type:'image/png'},
   {url:originUrl+'favicon-16.png?v=p5-white-1',sizes:'16x16',type:'image/png'},
   {url:originUrl+'favicon-32.png?v=p5-white-1',sizes:'32x32',type:'image/png'},
   {url:originUrl+'favicon.svg?v=p5-white-1',sizes:'any',type:'image/svg+xml'},
  ],
  apple:[{url:originUrl+'brand/search-icon-180.png?v=p5-white-1',sizes:'180x180',type:'image/png'}],
  shortcut:originUrl+'favicon.ico?v=p5-white-1',
 }:meta.icons;
 return {
  ...meta,
  ...(override?{title:{absolute:title},description}:{}),
  ...(icons?{icons}:{}),
  ...(description&&!meta.description&&!override?{description}:{}),
  // Owner-approved rule (scripts/verify-p5-mobile-seo.mjs): every route, posts
  // and guides included, shares the brand preview card.
  openGraph:{...meta.openGraph,...(shareUrl?{url:shareUrl}:{}),title,description,siteName:brand.name,images:[image]},
  twitter:{...meta.twitter,card:'summary_large_image',title,description,images:[BRAND_PAGE_IMAGE]},
 } as Metadata;
}
