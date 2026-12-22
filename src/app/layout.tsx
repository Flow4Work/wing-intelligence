import type { Metadata } from 'next';
import './globals.css';
export const metadata:Metadata={ title:'Wing Intelligence',description:'Independent growth marketing portfolio for Wing.',icons:{icon:'/brand/agent-mochi.webp'} };
export default function Layout({children}:{children:React.ReactNode}) {
 return <html data-scroll-behavior="smooth" lang="en" data-theme="light" suppressHydrationWarning><body><script dangerouslySetInnerHTML={{__html:"try{document.documentElement.dataset.theme=localStorage.getItem('wing-theme')==='dark'?'dark':'light'}catch(e){}"}}/>{children}</body></html>;
}