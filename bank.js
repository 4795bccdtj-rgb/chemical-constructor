export const titles=['Один элемент','Два элемента','Три и более','Формулы со скобками','Сложные формулы','Самостоятельная работа'];
export const banks=[
'H2 O2 N2 O3 Cl2 F2 Br2 I2 P4 S8 He Ne Ar Kr Xe Rn Fe Cu Al Mg Zn C Si',
'H2O CO2 SO2 SO3 NH3 CH4 H2S HCl MgO CaO Na2O Al2O3 Fe2O3 PCl3 SiO2 CO NO NO2 N2O H2O2 CaCl2 HF K2O',
'H2SO4 HNO3 H3PO4 H2CO3 Na2CO3 K2SO4 KMnO4 NaOH CaCO3 CuSO4 NH4Cl NaHCO3 NH4NO3 Na2HPO4 K2Cr2O7 KNO3 NaNO3 MgSO4 KOH LiOH NaClO3 KClO3',
'Ca(OH)2 Mg(OH)2 Al(OH)3 Fe(OH)3 Cu(NO3)2 Ca(NO3)2 Mg(NO3)2 Ba(NO3)2 Zn(OH)2 Fe(NO3)3 Ba(OH)2 Sr(OH)2 Fe(OH)2 Cu(OH)2 Ni(OH)2 Co(OH)2 Zn(NO3)2 Pb(NO3)2 Ni(NO3)2 Co(NO3)2 Sr(NO3)2',
'Al2(SO4)3 Fe2(SO4)3 (NH4)2SO4 (NH4)3PO4 Ca3(PO4)2 Mg3(PO4)2 Al2(CO3)3 (NH4)2CO3 Ca(HCO3)2 Fe(CH3COO)3 Mg(HCO3)2 Ba3(PO4)2 Zn3(PO4)2 Cu3(PO4)2 (NH4)2Cr2O7 (NH4)2HPO4 Cr2(SO4)3 Al2(SO3)3 Fe2(SO3)3 (NH4)2SO3',
'H2O SO2 CO2 NH3 H2SO4 Ca(OH)2 Al(OH)3 CaCl2 Al2(SO4)3 (NH4)2SO4 Ca3(PO4)2 Mg(NO3)2 K2Cr2O7 NaHCO3 Fe2O3 C6H12O6 C2H5OH CH3COOH Mg3(PO4)2 CuSO4 Na2CO3 H3PO4 NaCl KCl LiCl Li2O Li2CO3 Li2SO4 LiNO3 Na2SO3 K2CO3 KHCO3 Na3PO4 K3PO4 Na2SO4 MgCl2 BaCl2 ZnCl2 FeCl2 FeCl3 CuCl2 AgNO3 Ag2O PbO PbO2 SnO2 CaSO4 BaSO4 Na2S K2S MgS'].map(s=>s.split(' '));
export function shuffle(a){return [...a].sort(()=>0).map(x=>({x,r:Math.random()})).sort((a,b)=>a.r-b.r).map(o=>o.x)}
export function sequence(settings){if(settings.formulas?.length)return shuffle(settings.formulas).slice(0,settings.count).map(formula=>({formula,level:settings.level==='all'?6:+settings.level}));if(settings.level!=='all')return shuffle(banks[settings.level-1]).slice(0,settings.count).map(formula=>({formula,level:+settings.level}));let used=new Set(),out=[];for(let l=1;l<=6;l++){let n=settings.count;for(let formula of shuffle(banks[l-1].filter(f=>!used.has(f))).slice(0,n)){used.add(formula);out.push({formula,level:l})}}return out}
