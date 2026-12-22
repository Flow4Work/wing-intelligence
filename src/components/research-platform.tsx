'use client';
/* eslint-disable @next/next/no-img-element */
import {useState} from 'react';
import {Globe2,MessageSquare,Newspaper} from 'lucide-react';
import type {Lang} from '@/lib/types';
export const platformName=(s:string)=>/dcinside/i.test(s)?'DCInside':/fm\s*korea/i.test(s)?'FM Korea':/threads/i.test(s)?'Threads':/clien/i.test(s)?'Clien':/quasarzone/i.test(s)?'Quasarzone':/ppomppu/i.test(s)?'Ppomppu':s;
export const platformLabel=(s:string,lang:Lang)=>lang==='ko'?({'DCInside':'디시인사이드','FM Korea':'에펨코리아','Naver Blog':'네이버 블로그','Naver Cafe':'네이버 카페','Clien':'클리앙','Quasarzone':'퀘이사존','Ppomppu':'뽐뿌','News':'뉴스'}[platformName(s)]||platformName(s)):platformName(s);
const assets:Record<string,string>={'DCInside':'dcinside.ico','FM Korea':'fmkorea.ico','Naver Blog':'naver.ico','Naver Cafe':'naver.ico','Threads':'threads.ico','Clien':'clien.png','Quasarzone':'quasarzone.png','Ppomppu':'ppomppu.png','Brunch':'brunch.png','YouTube':'strategy/youtube.png'};
export function PlatformMark({name}:{name:string}){const p=platformName(name),src=assets[p];const [bad,setBad]=useState(false);const Icon=p==='News'?Newspaper:/clien|ppomppu|quasarzone/i.test(p)?MessageSquare:Globe2;return src&&!bad?<img className="mr-platform-icon" src={'/brand/'+src} alt="" onError={()=>setBad(true)}/>:<Icon className="mr-platform-icon" size={14}/>;}
