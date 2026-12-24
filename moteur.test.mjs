// node --test    (aucune solution de niveau ici : le dépôt est public)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const lireF=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const M={};vm.runInNewContext(lireF('moteur.js')+';Object.assign(M,{explorer,cause,verdict,lire,systeme})',{M});
const {niveaux}=JSON.parse(lireF('niveaux.json')),T=JSON.parse(lireF('textes.json'));
const mots={alphabet:'ABC'},bords={alphabet:'AB',ancrages:true,jokers:'AB'},arbres={alphabet:'ABC',sig:{A:0,B:0,C:2}};
const juge=(niv,regles,depart,attendu,plafond=1000,lmax=48)=>{const lu=M.lire(regles,niv);assert.deepEqual([...lu.fautes],[]);
  const s=M.systeme(niv,lu.regles),k=M.cause(depart,s,attendu,plafond,lmax);
  assert.equal(M.explorer(depart,s,attendu,plafond,lmax).ok,!k,'explorer et cause en désaccord');return k?k.type:'juste'};

test('tous les ordres doivent finir sur le mot attendu',()=>{
  assert.equal(juge(mots,'AB > C','ABAB','CC'),'juste');
  assert.equal(juge(mots,'AA > C','AAA','CA'),'faux');
  assert.equal(juge(mots,'A > B','C','C'),'juste')});
test('un seul ordre qui tourne en rond suffit à échouer',()=>{
  assert.equal(juge(mots,'AB > BA\nBA > AB','AB','AB'),'boucle');
  assert.equal(juge(arbres,'C(x,y) > C(y,x)','C(A,B)','C(A,B)'),'boucle')});
test('une règle qui grossit est vue sans explorer tout le graphe',()=>{
  const s=M.systeme(mots,M.lire('A > AA\nA > B\nB > A',mots).regles),t=performance.now();
  assert.ok(M.cause('ABABAB',s,'C',30000,48));assert.ok(performance.now()-t<200)});
test('le plafond est annoncé comme tel, pas comme une erreur',()=>{
  assert.equal(juge(mots,'A > B','AAAAAAAA','BBBBBBBB',20),'plafond');
  assert.equal(juge(mots,'A > B','AAAAAAAA','BBBBBBBB',256),'juste')});
test('accroches et lettres quelconques',()=>{
  assert.equal(juge(bords,'^B >\nB$ >','BABAB','ABA'),'juste');
  assert.equal(M.lire('12 > 21',bords).regles.length,4)});
test('chaque faute de saisie a sa raison, et une seule',()=>{
  const cas=[[mots,'AB','forme'],[mots,'> A','forme'],[mots,'AD > A','lettre'],[mots,'^A > B','lettre'],[mots,'AAAAAAA > A','longueur'],[bords,'A > ^B','ancre'],[bords,'1A > 2','absent'],
    [arbres,'C(x,x) > A','double'],[arbres,'C(x,y) > z','absent'],[arbres,'C(A) > A','terme'],[arbres,'x > A','nu'],[arbres,'E(A) > A','lettre'],[arbres,'C(x,y) >','forme']];
  for(const[niv,l,type]of cas){const lu=M.lire(l,niv);assert.equal(lu.raisons[0]?.type,type,l);assert.equal(lu.lignes,0,l)}
  for(const l of Object.keys(T))for(const c of['ligne','forme','terme','lettre','ancre','longueur','double','absent','nu'])assert.ok(T[l].ui['e_'+c],l+' e_'+c)});
test('niveaux : exemples parmi les essais, sorties lisibles, règles imposées valides',()=>{
  assert.equal(new Set(niveaux.map(n=>n.id)).size,niveaux.length);
  for(const n of niveaux){const e=new Map(n.tests),lm=n.lmax||48;assert.equal(e.size,n.tests.length,n.id);for(const x of n.ex)assert.ok(e.has(x),n.id+' '+x);
    const imp=M.lire(n.imposes.join('\n'),{alphabet:'ABCDE',ancrages:true,jokers:n.jokers||'AB',sig:n.sig});assert.equal(imp.fautes.length,0,n.id);
    const s=M.systeme(n,imp.regles);for(const o of e.values())assert.equal(M.explorer(o,s,o,2,lm).N.length,1,n.id+' : une règle imposée défait '+o)}});
test('les quatre langues ont les mêmes textes, et tous les niveaux',()=>{
  const cles=o=>Object.keys(o).sort();
  for(const l in T){assert.deepEqual(cles(T[l].ui),cles(T.fr.ui),l);assert.equal(T[l].chapitres.length,T.fr.chapitres.length);
    assert.deepEqual(cles(T[l].niv),niveaux.map(n=>n.id).sort(),l);
    for(const k in T.fr.ui)assert.deepEqual((T[l].ui[k].match(/\{\w\}/g)||[]).sort(),(T.fr.ui[k].match(/\{\w\}/g)||[]).sort(),l+' '+k)}});
test('index.html est à jour',()=>{const p=lireF('index.html');for(const f of['moteur.js','niveaux.json','textes.json'])assert.ok(p.includes(lireF(f)),f+' : relancer construire.py')});
