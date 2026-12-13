import type {Metadata} from 'next';
import {siteConfig,type PageData} from '@/content';
import {PageHeader} from '@/patterns/PageHeader';
import {SitemapDirectory,type SitemapGroup} from '@/patterns/SitemapDirectory';
import {FinalCta} from '@/parts/FinalCta';

/* HTML sitemap. Groups come from the header menu and footer in content/site.config.json,
   so a page added to the navigation appears here on the next build. */
const links=siteConfig.navigation.primary.flatMap(item=>'children' in item&&item.children?item.children:[item]).filter(l=>'href' in l&&l.href) as {label:string;href:string}[];
const solutions=links.filter(l=>l.href.startsWith('/solutions/'));
const products=links.filter(l=>l.href.startsWith('/products/')||l.href.startsWith('/technology/'));
const company=siteConfig.footer.columns.find(c=>c.heading==='Company')?.links.filter(l=>l.href!=='/sitemap')||[];
const groups:SitemapGroup[]=[
 {title:'Solutions',pages:solutions},
 {title:'Products & Technology',pages:products},
 {title:'Company',pages:[{label:'Home',href:'/'},...company,{label:'Sitemap',href:'/sitemap'}]},
];
const total=groups.reduce((n,g)=>n+g.pages.length,0);
const header={
 hero:{title:'Sitemap'},
 pageTop:{kicker:'FOREX TRADE TECHNOLOGY',title:'Sitemap',subtitle:`All ${total} pages of ${siteConfig.site.name} in ${groups.length} sections. Type in the box below to find a page quickly.`,breadcrumbs:[{label:'Home',href:'/'},{label:'Sitemap'}],backgroundImageKey:'support',viewTransition:'hero'},
} as unknown as PageData;

export const metadata:Metadata={
 title:`Sitemap | ${siteConfig.site.name}`,
 description:`Every page on ${siteConfig.site.name}: MT5 white label, brokerage setup, hosting, liquidity, CRM, KYC, payments, prop firm technology and company pages.`,
 alternates:{canonical:'/sitemap'},
};

export default function SitemapPage(){
 return <main id="main-content" className="bs-main bs-v4-dense bs-v5 bs-clean-page">
  <PageHeader page={header}/>
  <SitemapDirectory groups={groups}/>
  <FinalCta/>
 </main>;
}
