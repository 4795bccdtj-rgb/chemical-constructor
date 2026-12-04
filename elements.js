const symbols='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ');
const names='Водород Гелий Литий Бериллий Бор Углерод Азот Кислород Фтор Неон Натрий Магний Алюминий Кремний Фосфор Сера Хлор Аргон Калий Кальций Скандий Титан Ванадий Хром Марганец Железо Кобальт Никель Медь Цинк Галлий Германий Мышьяк Селен Бром Криптон Рубидий Стронций Иттрий Цирконий Ниобий Молибден Технеций Рутений Родий Палладий Серебро Кадмий Индий Олово Сурьма Теллур Иод Ксенон Цезий Барий Лантан Церий Празеодим Неодим Прометий Самарий Европий Гадолиний Тербий Диспрозий Гольмий Эрбий Тулий Иттербий Лютеций Гафний Тантал Вольфрам Рений Осмий Иридий Платина Золото Ртуть Таллий Свинец Висмут Полоний Астат Радон Франций Радий Актиний Торий Протактиний Уран Нептуний Плутоний Америций Кюрий Берклий Калифорний Эйнштейний Фермий Менделевий Нобелий Лоуренсий Резерфордий Дубний Сиборгий Борий Хассий Мейтнерий Дармштадтий Рентгений Коперниций Нихоний Флеровий Московий Ливерморий Теннессин Оганесон'.split(' ');
const masses=[1,4,7,9,11,12,14,16,19,20,23,24,27,28,31,32,35.5,40,39,40,45,48,51,52,55,56,59,59,64,65,70,73,75,79,80,84,85,88,89,91,93,96,98,101,103,106,108,112,115,119,122,128,127,131,133,137,139,140,141,144,145,150,152,157,159,163,165,167,169,173,175,178,181,184,186,190,192,195,197,201,204,207,209,209,210,222,223,226,227,232,231,238,237,244,243,247,247,251,252,257,258,259,266,267,268,269,270,277,278,281,282,285,286,289,290,293,294,294];
const colors={H:'#f3f5f7',O:'#ef5355',C:'#414c61',N:'#4188ed',S:'#f5cf43',Cl:'#57b66a',P:'#f49640',Na:'#a887dc',Ca:'#4bc6bf',Fe:'#a57b60',Cu:'#cc8a57',Mg:'#a7d779',Al:'#b7c4d4'};
// Traditional short form: eight groups; VIII has three transition-metal
// positions. Long periods occupy two rows, rather than eighteen renamed groups.
export const shortRows=[
{period:1,row:1,cells:['H','','','','','','','','','He']},
{period:2,row:2,cells:['Li','Be','B','C','N','O','F','','','Ne']},
{period:3,row:3,cells:['Na','Mg','Al','Si','P','S','Cl','','','Ar']},
{period:4,row:4,cells:['K','Ca','Sc','Ti','V','Cr','Mn','Fe','Co','Ni']},
{period:4,row:5,cells:['Cu','Zn','Ga','Ge','As','Se','Br','','','Kr']},
{period:5,row:6,cells:['Rb','Sr','Y','Zr','Nb','Mo','Tc','Ru','Rh','Pd']},
{period:5,row:7,cells:['Ag','Cd','In','Sn','Sb','Te','I','','','Xe']},
{period:6,row:8,cells:['Cs','Ba','La','Hf','Ta','W','Re','Os','Ir','Pt']},
{period:6,row:9,cells:['Au','Hg','Tl','Pb','Bi','Po','At','','','Rn']},
{period:7,row:10,cells:['Fr','Ra','Ac','Rf','Db','Sg','Bh','Hs','Mt','Ds']},
{period:7,row:11,cells:['Rg','Cn','Nh','Fl','Mc','Lv','Ts','','','Og']}
];
export const series=[{name:'Лантаноиды · период 6',cells:symbols.slice(57,71)},{name:'Актиноиды · период 7',cells:symbols.slice(89,103)}];
export const groups=['I','II','III','IV','V','VI','VII','VIII'];
export function subgroup(period,row,column){return period<=3?'А':row%2===0?(column<2?'А':'Б'):(column<2?'Б':'А')}
export const E=Object.fromEntries(symbols.map((s,i)=>[s,{symbol:s,name:names[i],z:i+1,mass:masses[i],color:colors[s]||`hsl(${(i*47)%360} 50% 69%)`,dark:['C','N','Fe'].includes(s)}]));
export const fmt=n=>String(n).replace('.',',');
