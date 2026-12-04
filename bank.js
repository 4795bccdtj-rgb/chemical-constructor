export const titles=['Простые соединения','Соединения с индексами','Несколько элементов','Формулы со скобками','Смешанные задания'];
export const legacyBanks=[
'H2 O2 N2 O3 Cl2 F2 Br2 I2 P4 S8 He Ne Ar Kr Xe Rn Fe Cu Al Mg Zn C Si',
'H2O CO2 SO2 SO3 NH3 CH4 H2S HCl MgO CaO Na2O Al2O3 Fe2O3 PCl3 SiO2 CO NO NO2 N2O H2O2 CaCl2 HF K2O',
'H2SO4 HNO3 H3PO4 H2CO3 Na2CO3 K2SO4 KMnO4 NaOH CaCO3 CuSO4 NH4Cl NaHCO3 NH4NO3 Na2HPO4 K2Cr2O7 KNO3 NaNO3 MgSO4 KOH LiOH NaClO3 KClO3',
'Ca(OH)2 Mg(OH)2 Al(OH)3 Fe(OH)3 Cu(NO3)2 Ca(NO3)2 Mg(NO3)2 Ba(NO3)2 Zn(OH)2 Fe(NO3)3 Ba(OH)2 Sr(OH)2 Fe(OH)2 Cu(OH)2 Ni(OH)2 Co(OH)2 Zn(NO3)2 Pb(NO3)2 Ni(NO3)2 Co(NO3)2 Sr(NO3)2',
'Al2(SO4)3 Fe2(SO4)3 (NH4)2SO4 (NH4)3PO4 Ca3(PO4)2 Mg3(PO4)2 Al2(CO3)3 (NH4)2CO3 Ca(HCO3)2 Fe(CH3COO)3 Mg(HCO3)2 Ba3(PO4)2 Zn3(PO4)2 Cu3(PO4)2 (NH4)2Cr2O7 (NH4)2HPO4 Cr2(SO4)3 Al2(SO3)3 Fe2(SO3)3 (NH4)2SO3',
'H2O SO2 CO2 NH3 H2SO4 Ca(OH)2 Al(OH)3 CaCl2 Al2(SO4)3 (NH4)2SO4 Ca3(PO4)2 Mg(NO3)2 K2Cr2O7 NaHCO3 Fe2O3 C6H12O6 C2H5OH CH3COOH Mg3(PO4)2 CuSO4 Na2CO3 H3PO4 NaCl KCl LiCl Li2O Li2CO3 Li2SO4 LiNO3 Na2SO3 K2CO3 KHCO3 Na3PO4 K3PO4 Na2SO4 MgCl2 BaCl2 ZnCl2 FeCl2 FeCl3 CuCl2 AgNO3 Ag2O PbO PbO2 SnO2 CaSO4 BaSO4 Na2S K2S MgS'].map(s=>s.split(' '));
// Keep the original catalogue for provenance; these salts are not suitable as
// examples of ordinary stable substances in an 8–9 grade exercise.
export const excluded = {'Al2(CO3)3':'Гидролизуется в воде; не используем как обычную соль.', 'Al2(SO3)3':'Неустойчивая соль.', 'Fe2(SO3)3':'Неустойчивая соль.'};
const all=[...new Set([...legacyBanks.flat(),...'H2O HCl MgO NaCl KCl LiCl CaO HF HBr HI NaF KF LiF LiBr LiI ZnO CuO FeO AgCl AgBr C2H6 C3H8'.split(' ')])].filter(f=>!excluded[f]);
export const banks=[
'H2O HCl MgO NaCl KCl LiCl CaO HF HBr HI NaF KF LiF LiBr LiI ZnO CuO FeO AgCl AgBr'.split(' '),
[...legacyBanks[1].filter(f=>!['H2O','HCl','MgO','CaO','HF'].includes(f)),'C2H6','C3H8'],
legacyBanks[2],
[...legacyBanks[3],...legacyBanks[4]].filter(f=>!excluded[f]),
all
];
export function shuffle(a){const out=[...a];for(let i=out.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[out[i],out[j]]=[out[j],out[i]]}return out}
export function sequence(settings){
  if(settings.formulas?.length)return shuffle(settings.formulas).slice(0,settings.count).map(formula=>({formula,level:settings.level==='all'?5:Math.min(5,+settings.level)}));
  if(settings.level!=='all')return shuffle(banks[Math.min(5,+settings.level)-1]).slice(0,settings.count).map(formula=>({formula,level:Math.min(5,+settings.level)}));
  let used=new Set(),out=[];
  for(let l=1;l<=5;l++)for(const formula of shuffle(banks[l-1].filter(f=>!used.has(f))).slice(0,settings.count)){used.add(formula);out.push({formula,level:l})}
  return out;
}
