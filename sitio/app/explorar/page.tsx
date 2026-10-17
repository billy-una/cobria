"use client";
import { useMemo, useState } from "react";
import catalog from "../../public/catalogo.json";
import curriculum from "../../../editorial/curriculum.json";
import { SiteFrame } from "../site-frame";

const patterns=catalog.items.map(item=>({kind:"Patrón",title:item.nombre,description:item.proposito,detail:item.familia,href:`/patrones/${item.slug}`}));
const lessons=curriculum.modules.flatMap(module=>module.lessons.map((lesson,index)=>({kind:"Lección",title:lesson.title,description:lesson.simple,detail:module.title,href:`/aprender/${module.key}/${index+1}`})));
const labs=curriculum.labs.map(lab=>({kind:"Laboratorio",title:lab.title,description:lab.objective,detail:lab.id,href:`/laboratorio#${lab.id.toLowerCase()}`}));
const practices=curriculum.practices.map(practice=>({kind:"Práctica",title:practice.title,description:practice.rule,detail:practice.id,href:`/construir#practica-${practice.id.toLowerCase()}`}));
const all=[...patterns,...lessons,...labs,...practices];

export default function Page(){
  const [query,setQuery]=useState(""); const [kind,setKind]=useState("Todos");
  const filtered=useMemo(()=>all.filter(item=>(kind==="Todos"||item.kind===kind)&&`${item.title} ${item.description} ${item.detail}`.toLowerCase().includes(query.toLowerCase())),[query,kind]);
  return <SiteFrame><div className="page-shell"><header><p className="eyebrow">Buscador de conocimiento</p><h1>Encuentra una decisión, una lección o una práctica.</h1><p className="lead">La búsqueda recorre las {curriculum.lessonCount} lecciones, los treinta patrones, los treinta laboratorios y las {curriculum.practiceCount} prácticas de organización y operación.</p></header><div className="search-controls"><label><span className="sr-only">Buscar</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ej.: ámbito, caché, offline, despliegue, RAG…"/></label><label><span className="sr-only">Tipo</span><select value={kind} onChange={event=>setKind(event.target.value)}>{["Todos","Lección","Patrón","Laboratorio","Práctica"].map(value=><option key={value}>{value}</option>)}</select></label></div><p className="search-count" aria-live="polite">{filtered.length} resultados</p><section className="search-grid">{filtered.map(item=><article className="search-card" key={`${item.kind}-${item.href}`}><p className="eyebrow">{item.kind} · {item.detail}</p><h2>{item.title}</h2><p>{item.description}</p><a href={item.href}><b>Abrir →</b></a></article>)}</section></div></SiteFrame>;
}
