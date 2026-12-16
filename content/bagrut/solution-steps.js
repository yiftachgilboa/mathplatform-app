// Each row pairs the general formula with the unsimplified substitution for a section.
// A section can use several formulas. Keep those pairs in their order of use.
const solutionSteps=new Map();
function addSolutionSteps(topic,year,session,rows){
  const slug=year+'-'+{a:'summer-a',b:'summer-b',w:'winter'}[session];
  for(const row of rows.trim().split('\n')){
    const [section,formula,substitution]=row.trim().split('~');
    const key=topic+':'+slug+':'+section;
    if(!solutionSteps.has(key))solutionSteps.set(key,[]);
    solutionSteps.get(key).push([formula,substitution]);
  }
}

addSolutionSteps(2,2026,'b',`
א~M(t)−M(t+1)=M₀·q^t(1−q)~M(0)−M(1)=M₀·q⁰(1−q) ; M(1)−M(2)=M₀·q¹(1−q)
ב~M(t)=M₀·q^t~253000·0.95^(10)=313000·q^(10)
ג~M(t)=M₀·q^t~98000=313000·q^t
ד~M(t)=M₀·q^t~1.17M₀=M₀·1.02^t
`);
addSolutionSteps(2,2026,'a',`
א~M(t)=M₀·q^t~A(5)=50·(1+0.10)⁵
ב~M(t)=M₀·q^t~3M₀=M₀·q⁶
ד~M(t)=M₀·q^t~B₀·q⁵=50·1.1⁵−30
ה~M(t)=M₀·q^t~50·1.10^t=20.22598·1.20093696^t
`);
addSolutionSteps(2,2026,'w',`
א~T(t)/P(t)=[[T₀·q₁^t|P₀·q₂^t]]~T₀>P₀ ; T(t)/P(t)<1
ב~T(t)=T₀·q^t~15=42·(1−0.04)^t
ג~P(t)=P₀·q^t~0.88P₀=P₀·q⁶
ד~M(t)=M₀·q^t~31=P₀·(0.88^(1/6))^(10) ; 42·0.96^t=P₀·(0.88^(1/6))^t
`);
addSolutionSteps(2,2025,'b',`
ב~M(t)=M₀·q^t~7350=5000·q⁵
ג~M(t)=M₀·q^t~B(5)=3032·1.16⁵ ; A(5)−B(5)=7350−B(5)
ד~M(t)=M₀·q^t~5000·1.08^t=3032·1.16^t
ה~M(u)=M(0)·q^u~2450=(5000·1.08⁷)·(1−0.08)^u
`);
addSolutionSteps(2,2025,'a',`
א~M(t)=M₀·q^t~600·1.05^t=a·1.10^t
ב~M(t)=M₀·q^t~a·1.10^(17)=2·600·1.05^(17)
ג~M(t)=M₀·q^t~0.53M₀=M₀·q⁵
ד~M(t)=M₀·q^t~M₀·0.92^t=2M₀·(0.53^(1/5))^t
`);
addSolutionSteps(2,2025,'w',`
א~M(t)=M₀·q^t~7400·q₁⁷=3700·q₂⁷
ב~M(t)=M₀·q^t~7400·qₘ⁷=3700·0.96⁷
ג~M(t)=M₀·q^t~7400·(0.96·0.5^(1/7))^t=(3700·0.96^t)/3
ד~q^t=M(t)/M₀~1.22^t=7.5
`);
addSolutionSteps(2,2024,'b',`
א~M(t)=M₀·q^t~0.45M₀=M₀·q⁸
ב~M(t)=M₀·q^t ; p=100(1−M(t)/M₀)~M(10)=M₀·(0.45^(1/8))^(10) ; p=100(1−M(10)/M₀)
ג~M(t)=M₀·q^t~0.67M₀=M₀·(0.45^(1/8))^t
ד~M(t+u)=M₀·q₁^t·q₂^u~M(12+24)=600·(0.45^(1/8))^(12)·1.05^(24)
`);
addSolutionSteps(2,2024,'a',`
א~M(t)=M₀·q^t~620000·q^(10)=980000·1.07^(10)
ב(1)~M(t)=M₀·q^t~M(10)=980000·(1+0.07)^(10)
ב(2)~M(t)=M₀·q^t~620000·q^(10)=980000·1.07^(10)
ג~M(t)=M₀·q^t~1927808·0.91992^t<620000
`);
addSolutionSteps(2,2024,'w',`
ג~M(t)=M₀·q^t~A(7)=7·0.96⁷ ; B(7)=10·0.91⁷
ד~M(t)=M₀·q^t~7·0.96^t=10·0.91^t
ה~M(t)=M₀·q^t~1.5M₀=M₀·q^(10)
`);
addSolutionSteps(2,2023,'b',`
א(1)~M(t)=M₀·q^t~M(2)=1000000·(1+0.0145)²
א(2)~M(t)=M₀·q^t~M(1/4)=1000000·1.0145^(1/4)
א(3)~M(t)=M₀·q^t~2103353.05=2000000·1.0145^t
ב~q²=q₁·q₂~q²=(1+0.01)·(1+0.022)
`);
addSolutionSteps(2,2023,'a',`
א~q=1+p/100~q=1+1.5/100
ב~M(t)=M₀·q^t~f(20)=10000·1.015^(20)
ג~q=1+p/100~q=1+15/100
ה~M(t)=M₀·q^t~1000·1.15^t>10000·1.015^t
`);

addSolutionSteps(0,2026,'b',`
א~aₙ=aₖ·q^(n−k)~aₖ·3.375=aₖ·q³
ב~aₙ=a₁·q^(n−1)~a₁+a₁·1.5⁴=2425
ג~bₙ=bₖ+(n−k)d ; Sₙ=[[n(b₁+bₙ)|2]]~6300=[[18((230−d)+(230+16d))|2]]
ד~Sₙ=[[a₁(q^n−1)|q−1]]~S₅=[[400(1.5⁵−1)|1.5−1]]
`);
addSolutionSteps(0,2026,'a',`
א~aₙ=a₁+(n−1)d~a₁+(a₁+(4−1)·3)=149
ב~aₙ=a₁+(n−1)d ; Sₙ=[[n(a₁+aₙ)|2]]~a₁₆=70+(16−1)·3 ; S₁₆=[[16(70+115)|2]]
ג~Sₙ=[[n(b₁+bₙ)|2]] ; bₙ=b₁+(n−1)d~1480−480=[[16(b₁+115)|2]] ; 115=b₁+(16−1)d
ד~Sₙ=[[a₁(q^n−1)|q−1]]~2480=[[a₁(2⁵−1)|2−1]]
`);
addSolutionSteps(0,2026,'w',`
א~aₙ=a₁·q^(n−1)~a₁+a₁·2+a₁·2²=420
ב~Sₙ=[[a₁(q^n−1)|q−1]]~50·S₇=50·[[60(2⁷−1)|2−1]]
ג~Sₙ=[[n(2a₁+(n−1)d)|2]]~190500=[[n(2·4315+(n−1)·315)|2]]
ד~aₙ=a₁+(n−1)d~a₁₂+a₁₃=(4315+(12−1)·315)+(4315+(13−1)·315)
`);
addSolutionSteps(0,2025,'b',`
א~aₙ=a₁+(n−1)d~a₁+(5−1)d=3a₁ ; a₁+(a₁+(2−1)d)=2100
ב~Sₙ=[[n(2a₁+(n−1)d)|2]]~22680=[[n(2·840+(n−1)·420)|2]]
ג~aₙ=a₁+(n−1)d ; Sₙ=[[b₁(q^n−1)|q−1]]~a₁₂=840+(12−1)·420 ; 5460=[[b₁(3⁴−1)|3−1]]
`);
addSolutionSteps(0,2025,'a',`
א~aₙ=a₁+(n−1)d~(a₁+(2−1)d)+(a₁+(4−1)d)=a₁+(6−1)d
ב~bₙ=b₁·q^(n−1)~24=(3·18)·q^(3−1)
ג~S∞=[[b₁|1−q]]~S∞=[[18·(−2/3)|1−(−2/3)²]]
`);
addSolutionSteps(0,2025,'w',`
א~aₙ=aₖ·q^(n−k)~a₆=a₂·q^(6−2) ; a₆/a₂=81
ב~aₙ=a₁·q^(n−1)~1944=a₁·3^(5−1)+a₁·3^(6−1)
ג~Sₙ=[[a₁(q^n−1)|q−1]]~S₁₀=[[6(3^(10)−1)|3−1]]
ד~bₙ=b₁+(n−1)d ; Sₙ=[[n(b₁+bₙ)|2]]~b₁₇=45d+(17−1)d ; 16104=[[33(2b₁₇)|2]]
`);
addSolutionSteps(0,2024,'b',`
א~aₙ=a₁+(n−1)d~7=a₁+(12−1)·5
ב~Sₙ=[[n(a₁+aₙ)|2]]~S₁₂=[[12(−48+62)|2]]
ג(1)~cₙ=aₙ+bₙ~c₁=−48+3
ג(2)~d꜀=c₂−c₁~d꜀=(a₁+5+b₁+d)−(a₁+b₁)
ג(3)~Sₙ=[[n(c₁+cₙ)|2]] ; cₙ=c₁+(n−1)d꜀~3013=[[23(2c₁₂)|2]] ; c₁₂=−45+(12−1)(5+d)
`);
addSolutionSteps(0,2024,'a',`
א~Sₙ=[[n(a₁+aₙ)|2]]~220=[[11(a₁+3a₁)|2]]
ב~S₂ₖ₊₁=(2k+1)·aₖ₊₁~220=11·a₆
ג~Sₙ=[[n(a₁+aₙ)|2]]~S₆=[[6(10+30)|2]]
ד~Sₙ=[[n(2a₁+(n−1)d)|2]]~440=[[n(2·10+(n−1)·3)|2]]
`);
addSolutionSteps(0,2024,'w',`
א~Sₙ=[[n(a₁+aₙ)|2]] ; aₙ=a₁+(n−1)d~167500=[[50(900+a₅₀)|2]] ; a₅₀=900+(50−1)d
ב~aₙ=aₖ·q^(n−k)~1280=160·q³ ; 160=a₁·q³
ד~Sₙ=[[a₁(q^n−1)|q−1]]~S₁₃=[[20(2^(13)−1)|2−1]]
`);

addSolutionSteps(1,2026,'b',`
א(1)~XY=XA+AY~A′C′=A′B′+B′C′=u+v
א(2)~XY=XZ+ZW+WY~FE=FC+CC′+C′E
ב~‖v‖=√(x²+y²+z²)~‖A′C′‖=√(4²+4²+0²)
ג~‖v‖²=x²+y²+z²~(3√2)²=(−4/4)²+(4/4)²+‖w‖²
ד(1)~a·b=aₓbₓ+aᵧbᵧ+a_zb_z~FE·(u+v)=(−(1/4)u+(1/4)v+w)·(u+v)
ד(2)~S=[[bh|2]]~S=[[4√2·3√2|2]]
`);
addSolutionSteps(1,2026,'a',`
א(1)~XY=XZ+ZY~BC=BA+AC ; BS=BA+AS
א(2)~XY=XZ+ZY~AE=AB+BE ; AF=AB+BF
ב~S=[[ab·sin θ|2]] ; V=[[Sh|3]]~S=[[6·6·sin(120°)|2]] ; V=[[9√3·8|3]]
ג(1)~u·v=‖u‖·‖v‖·cos θ~u·v=6·6·cos(120°)
ד(2)~‖v‖=√(x²+y²+z²) ; S=[[bh|2]]~‖AE‖=√(3²+4²+0²) ; S=[[5·2√3|2]]
`);
addSolutionSteps(1,2026,'w',`
א~XY=XZ+ZY~CM=CC′+C′M ; PM=PA′+A′D′+D′M
ב~u·v=‖u‖·‖v‖·cos θ~u·v=8·10·cos(60°)
ג~S=ab·sin θ ; h=V/S~S=8·10·sin(60°) ; h=480√3/(8·10·sin(60°))
ה(2)~S=[[bh|2]]~S=[[√165·√160|2]]
`);
addSolutionSteps(1,2025,'b',`
א~XY=XZ+ZY~SB=SA+AB ; SC=SA+AC
ב~EF=SF−SE~EF=(3/4)SC−(3/4)SB
ג~XY=Y−X ; EF=(3/4)BC~BC=(13,15,3)−(1,−1,3) ; EF=(3/4)(12,16,0)
ד~F=E+EF~F=(5,1,6)+(9,12,0)
ה(1)~cos θ=[[a·b|‖a‖·‖b‖]]~cos θ=[[(1·10)+(−11·1)+(3·3)|√(1²+(−11)²+3²)·√(10²+1²+3²)]]
ה(2)~S=[[√(‖a‖²·‖b‖²−(a·b)²)|2]]~S=[[√((1²+(−11)²+3²)·(10²+1²+3²)−8²)|2]]
`);
addSolutionSteps(1,2025,'a',`
א~AD=(AB+AC)/2 ; AM=AE+EM~AD=(u+v)/2 ; AM=AE+(2/3)ED
ג~D=(B+C)/2 ; M=E+r(D−E)~D=((12,0,0)+(0,12,0))/2 ; M=(0,0,12)+(2/3)((6,6,0)−(0,0,12))
ד~S=[[bh|2]]~S=[[4√3·2√6|2]]
`);
addSolutionSteps(1,2025,'w',`
א~XY=XZ+ZY~AM=AB+BM ; MP=AP−AM
ב(2)~S=[[bh|2]]~S=[[8√2·4√38|2]]
ג~M=(X+Y)/2~M=((8,24,0)+(0,24,24))/2
ד~a·b=aₓbₓ+aᵧbᵧ+a_zb_z~MP·MB=(−4)·4+(−24)·0+(−4)·(−12)
`);
addSolutionSteps(1,2024,'b',`
א(1)~XY=XZ+ZY~CE=CA+AE ; AM=AC+(2/3)CE
ב~M=C+r(E−C)~M=(6,6,0)+(2/3)((0,0,6)−(6,6,0))
ג~S=[[bh|2]]~S=[[2√6·4√3|2]]
`);
addSolutionSteps(1,2024,'a',`
א~XY=XZ+ZY~SD=SA+AD
ב~a⊥b ⇒ a·b=0~(v−w)·v=0
ג~‖a+b−c‖²=‖a‖²+‖b‖²+‖c‖²+2a·b−2a·c−2b·c~17=4²+4²+‖w‖²+2·0−2·16−2·16
ד(2)~V=[[Sh|3]]~V=[[4²·√17|3]]
`);
addSolutionSteps(1,2024,'w',`
א~E=(A+S)/2 ; XY=XZ+ZY~AE=(u+v+w)/2 ; EB=AB−AE ; ED=AD−AE
ג(1)~‖v‖=√(x²+y²+z²)~‖AB‖=√(12+4)
ג(2)~S=ab·sin θ ; V=[[Sh|3]]~S=4·4·sin(60°) ; V=[[4·(4·4·sin(60°))|3]]
`);
addSolutionSteps(1,2023,'b',`
א~V=abc~80=2·5·h
ב~P=X+r(Y−X)~E=C+0.75(C′−C) ; F=D+(1/2)(D′−D) ; K=B+(1/2)(C′−B)
ג(1)~cos θ=[[a·b|‖a‖·‖b‖]]~cos θ=[[0·1+(−5)·0+(−2)·(−2)|√(0²+(−5)²+(−2)²)·√(1²+0²+(−2)²)]]
ג(2)~S=√(‖a‖²·‖b‖²−(a·b)²)~S=√((5²+2²)·(1²+2²)−4²)
ד(1)~M=F+FM~M=(0,0,4)+(1,0,−2)
`);
addSolutionSteps(1,2023,'a',`
א~XY=XZ+ZY~DE=DB+BE ; BE=(1/9)(u−v)+(4/9)(w−v)
ב(1)~‖a‖²=x²+y²+z²~‖BA‖²=2²+1² ; ‖BC‖²=1²+1²
ב(2)~cos θ=[[a·b|‖a‖·‖b‖]]~cos θ=[[1|√5·√2]]
ב(3)~sin θ=√(1−cos² θ) ; S=[[ab·sin θ|2]]~sin θ=√(1−(1/√10)²) ; S=[[√5·√2·(3/√10)|2]]
ד~V=[[Sh|3]]~V=[[(1/2)·2|3]]
`);
addSolutionSteps(1,2023,'w',`
א(1)~XY=XZ+ZY~BD′=BA+AD+DD′ ; AE=(1/2)AD′
א(2)~XY=XZ+ZW+WY~BF=BA+AE+EF
ב~u⊥v ; u⊥w ⇒ u·v=u·w=0~AB·AE=(u·v+u·w)/2
ג(1)~V=a²h~16=2²h
ג(2)~‖v‖=√(x²+y²+z²)~‖BF‖=√((−2/2)²+(2/2)²+(4/2)²)
ד(1)~cos θ=[[a·b|‖a‖·‖b‖]]~cos θ=[[2|2·√6]]
ד(2)~α+β+γ+δ=360°~∢EFB=360°−90°−90°−65.91°
`);

const productRule="(uv)′=u′v+uv′";
const quotientRule="(u/v)′=[[u′v−uv′|v²]]";
const signedArea="∫ₐᵇ f′(x)dx=f(b)−f(a)";
addSolutionSteps(3,2026,'b',`
א~${productRule}~f′(x)=6x·eˣ+(3x²−a)eˣ
א~f′(x)=(3x²+6x−a)eˣ~0=(3·1²+6·1−a)e¹
ב~f(x)=(3x²−9)eˣ~f(−3)=(3(−3)²−9)e^(−3) ; f(1)=(3·1²−9)e¹
ג~f(x)=(3x²−9)eˣ~f(0)=(3·0²−9)e⁰
ה(2)~g(x)=|f(x)|~g(−3)=|(3(−3)²−9)e^(−3)| ; g(1)=|(3·1²−9)e¹|
`);
addSolutionSteps(3,2026,'a',`
א~${productRule}~f′(x)=(−4)e^(2x−1)+(a−4x)·2e^(2x−1)
א~f′(x)=(2a−4−8x)e^(2x−1)~16/e=(2a−4−8·0)e^(2·0−1)
ב(1)~f(x)=(10−4x)e^(2x−1)~f(0)=(10−4·0)e^(2·0−1)
ב(2)~f(x)=(10−4x)e^(2x−1)~f(2)=(10−4·2)e^(2·2−1)
ו~∫ₐᵇ g(x)dx=G(b)−G(a) ; ∫e^(kx+c)dx=(1/k)e^(kx+c)+C~S=[(4/2)e^(2·(3/2)−1)]−[(4/2)e^(2·0−1)]
`);
addSolutionSteps(3,2026,'w',`
ג~f(x)=[[14x²|e^(x²+3)]]~f(−x)=[[14(−x)²|e^((−x)²+3)]]
ד~${quotientRule}~f′(x)=[[28x·e^(x²+3)−14x²·2x·e^(x²+3)|(e^(x²+3))²]]
ד~f(x)=[[14x²|e^(x²+3)]]~f(±1)=[[14(±1)²|e^((±1)²+3)]] ; f(0)=[[14·0²|e^(0²+3)]]
ו~${signedArea}~S=−(f(0)−f(−1))+(f(1)−f(0))
`);
addSolutionSteps(3,2025,'b',`
א(2)~f(x)=[[e²ˣ|eˣ−4]]~e^(2ln 4) ; e^(ln 4)−4
ב~f(x)=[[e²ˣ|eˣ−4]]~f(0)=[[e^(2·0)|e⁰−4]]
ג~${quotientRule}~f′(x)=[[2e²ˣ(eˣ−4)−e²ˣ·eˣ|(eˣ−4)²]]
ג~f(x)=[[e²ˣ|eˣ−4]]~f(ln 8)=[[e^(2ln 8)|e^(ln 8)−4]]
ה~${signedArea}~S=[[e^(2ln 12)|e^(ln 12)−4]]−[[e^(2ln 8)|e^(ln 8)−4]]
`);
addSolutionSteps(3,2025,'a',`
א~v(x)=x²−4x+a ; v(2)=0~2²−4·2+a=0
ב(2)~f(x)=[[e²ˣ|(x−2)²]]~f(0)=[[e^(2·0)|(0−2)²]]
ב(3)~${quotientRule}~f′(x)=[[2e²ˣ(x−2)²−e²ˣ·2(x−2)|((x−2)²)²]]
ב(3)~f(x)=[[e²ˣ|(x−2)²]]~f(3)=[[e^(2·3)|(3−2)²]]
`);
addSolutionSteps(3,2025,'w',`
ב(2)~${productRule}~f′(x)=2x·e^(1−2x)+(x²−2)(−2)e^(1−2x)
ב(2)~f(x)=(x²−2)e^(1−2x)~f(−1)=((−1)²−2)e^(1−2·(−1)) ; f(2)=(2²−2)e^(1−2·2)
ג~f(x)=(x²−2)e^(1−2x)~f(0)=(0²−2)e^(1−2·0)
ד(2)~g(x)=7e^(1−2x)~g(±3)=7e^(1−2·(±3))
ה~∫ₐᵇ g(x)dx=G(b)−G(a) ; ∫e^(kx+c)dx=(1/k)e^(kx+c)+C~S=(7/(−2))e^(1−2·3)−(7/(−2))e^(1−2·(−3))
`);
addSolutionSteps(3,2024,'b',`
א(2)~u(x)=e^(ax−1) ; v(x)=x²~u(0)=e^(a·0−1) ; v(0)=0²
ב~f(x)=[[e^(ax−1)|x²]]~f(−1)=[[e^(a·(−1)−1)|(−1)²]]=e^(−3)
ג(1)~${quotientRule}~f′(x)=[[2e^(2x−1)·x²−e^(2x−1)·2x|(x²)²]]
`);
addSolutionSteps(3,2024,'a',`
א(2)~u(x)=e²ˣ ; v(x)=eˣ−3~u(ln 3)=e^(2ln 3) ; v(ln 3)=e^(ln 3)−3
ב~f(x)=[[e²ˣ|eˣ−3]]~f(0)=[[e^(2·0)|e⁰−3]]
ג~${quotientRule}~f′(x)=[[2e²ˣ(eˣ−3)−e²ˣ·eˣ|(eˣ−3)²]]
ג~f(x)=[[e²ˣ|eˣ−3]]~f(ln 6)=[[e^(2ln 6)|e^(ln 6)−3]]
ו(1)~g(x)=15−f(x)~g(ln 6)=15−[[e^(2ln 6)|e^(ln 6)−3]]
`);
addSolutionSteps(3,2024,'w',`
ב(2)~f(x)=(x−4)²e^(x−3)~f(0)=(0−4)²e^(0−3)
ב(3)~${productRule}~f′(x)=2(x−4)e^(x−3)+(x−4)²e^(x−3)
ב(3)~f(x)=(x−4)²e^(x−3)~f(2)=(2−4)²e^(2−3) ; f(4)=(4−4)²e^(4−3)
ג~${signedArea}~S=(2−4)²e^(2−3)−(4−4)²e^(4−3)
ד~S=2(f(a)−f(b))~S=2(f(2)−f(4))
`);
addSolutionSteps(3,2023,'b',`
ב(2)~${productRule}~f′(x)=(4x−11)e^(4−x)+(2x²−11x+14)(−e^(4−x))
ב(2)~f(x)=(2x²−11x+14)e^(4−x)~f(5/2)=(2(5/2)²−11(5/2)+14)e^(4−5/2) ; f(5)=(2·5²−11·5+14)e^(4−5)
ה~${signedArea}~S=f(5)−f(5/2)
`);
addSolutionSteps(3,2023,'a',`
א~f(x)=eˣ(eˣ−6)²~f(0)=e⁰(e⁰−6)²
ב~(a−b)²=a²−2ab+b²~(eˣ−6)²=(eˣ)²−2·eˣ·6+6²
ג~(e^(kx))′=ke^(kx)~f′(x)=3e³ˣ−12·2e²ˣ+36eˣ
ג~f(x)=eˣ(eˣ−6)²~f(ln 2)=e^(ln 2)(e^(ln 2)−6)² ; f(ln 6)=e^(ln 6)(e^(ln 6)−6)²
ה(1)~f(x)=g(x)~eˣ(eˣ−6)²=e³ˣ
ה(2)~g(x)=e³ˣ~g(0)=e^(3·0) ; g(ln 3)=e^(3ln 3)
ה(3)~∫ₐᵇ (f(x)−g(x))dx=H(b)−H(a)~S=(36e^(ln 3)−6e^(2ln 3))−(36e⁰−6e^(2·0))
`);
for(const topic of [3,4]){
  addSolutionSteps(topic,2023,'w',`
א~f(x)=(ln x)²−a·ln x+3~0=(ln(e³))²−a·ln(e³)+3
`);
}
addSolutionSteps(3,2023,'w',`
ד~(ln x)′=1/x ; f(x)=(ln x)²−4ln x+3~f′(x)=2ln x·(1/x)−4·(1/x) ; f(e²)=(ln(e²))²−4ln(e²)+3
`);

addSolutionSteps(4,2026,'b',`
ג(1)~${quotientRule}~f′(x)=[[2x(4ln x−6)−x²·(4/x)|(4ln x−6)²]]
ג(1)~f(x)=[[x²|4ln x−6]]~f(e²)=[[(e²)²|4ln(e²)−6]]
ד(2)~${signedArea}~S=[[(e³)²|4ln(e³)−6]]−[[(e²)²|4ln(e²)−6]]
`);
addSolutionSteps(4,2026,'a',`
ב(2)~${quotientRule}~f′(x)=[[28ln x·(1/x)·x²−14(ln x)²·2x|(x²)²]]
ב(2)~f(x)=[[14(ln x)²|x²]]~f(1)=[[14(ln 1)²|1²]] ; f(e)=[[14(ln e)²|e²]]
ד(2)~g(x)=f(x−c) ⇒ (x,y)→(x+c,y)~(1,0)→(1+4,0) ; (e,14/e²)→(e+4,14/e²)
`);
addSolutionSteps(4,2026,'w',`
ב~${productRule}~f′(x)=a(2−ln x)+ax(−1/x)
ב~f′(x)=a(1−ln x)~−8=a(1−ln(e³))
ג(1)~f(x)=ax(2−ln x)~f(e)=4e(2−ln e)
ד(1)~g(x)=−2f(x)+37~g(e)=−2(4e(2−ln e))+37
ד(2)~f(x)=g(x)~f(x)=−2f(x)+37
`);
addSolutionSteps(4,2025,'b',`
ג~${productRule}~f′(x)=2x(ln x−2)+x²·(1/x)
ג~f(x)=x²(ln x−2)~f(e^(1.5))=(e^(1.5))²(ln(e^(1.5))−2)
ד~f(x)=x²(ln x−2)~f(e²)=(e²)²(ln(e²)−2)
ה(1)~g(x)=a·f(x)~0.6e³=a·(−(e³/2))
ה(2–3)~g′(x)=a·f′(x) ; g(x)=a·f(x)~g′(x)=−1.2·f′(x) ; g(e²)=−1.2·(e²)²(ln(e²)−2)
`);
addSolutionSteps(4,2025,'a',`
ב(2)~${productRule}~f′(x)=3(ln x)²+3x·2ln x·(1/x)
ב(2)~f(x)=3x(ln x)²~f(e^(−2))=3e^(−2)(ln(e^(−2)))² ; f(1)=3·1·(ln 1)²
ד~${signedArea}~S=3e^(−2)(ln(e^(−2)))²−3·1·(ln 1)²
`);
addSolutionSteps(4,2025,'w',`
א(2)~u(x)=12x ; v(x)=(ln x)²~u(1)=12·1 ; v(1)=(ln 1)²
ב(1)~${quotientRule}~f′(x)=[[12(ln x)²−12x·2ln x·(1/x)|((ln x)²)²]]
ב(1)~f(x)=[[12x|(ln x)²]]~f(e²)=[[12e²|(ln(e²))²]]
ד(1)~g′(x)=f(x)−c~g′(x)=f(x)−4
ד(2)~g′(x)=f(x)−c~g′(x)=f(x)−24
`);
addSolutionSteps(4,2024,'b',`
ב(2)~${productRule}~f′(x)=2x(2ln x−1)+x²·(2/x)
ב(2)~f(x)=x²(2ln x−1)~f(1)=1²(2ln 1−1)
ד~${signedArea}~S=(√e)²(2ln(√e)−1)−1²(2ln 1−1)
`);
addSolutionSteps(4,2024,'a',`
ב~${productRule}~f′(x)=a·ln(2x)+ax·(2/(2x))
ב~f′(x)=a(ln(2x)+1)~6=a(ln(2·(e/2))+1)
ד~f(x)=3x·ln(2x)~f(1/(2e))=3·(1/(2e))·ln(2·(1/(2e)))
ו~${signedArea}~S=3e·ln(2e)−3·(1/(2e))·ln(2·(1/(2e)))
`);
addSolutionSteps(4,2024,'w',`
ב~${quotientRule}~f′(x)=[[6x(2ln x+1)−3x²·(2/x)|(2ln x+1)²]]
ב~f(x)=[[3x²|2ln x+1]]~f(1)=[[3·1²|2ln 1+1]]
ה~f(x)=[[3x²|2ln x+1]] ; y=t−5~t=[[3·1²|2ln 1+1]] ; y=3−5
`);
addSolutionSteps(4,2023,'b',`
ג~${quotientRule}~f′(x)=[[2ln x·(1/x)·4x−4(ln x)²|(4x)²]]
ה(1)~f(x)=[[(ln x)²|4x]]~f(e²)=[[(ln(e²))²|4e²]]
ה(2)~g(x)=−f(x)~g(e²)=−[[(ln(e²))²|4e²]]
`);
addSolutionSteps(4,2023,'a',`
ד~(ln h(x))′=[[h′(x)|h(x)]]~f′(x)=[[−6x²+12x|−2x³+6x²]]
ה~g(x)=4−ln(h(x))~g(2)=4−ln(−2·2³+6·2²)
`);
addSolutionSteps(4,2023,'w',`
ו~f(x)=(ln x)²−4ln x+3 ; g(x)=|f(x)|~g(e²)=|(ln(e²))²−4ln(e²)+3|
`);

const dotProduct="a·b=aₓbₓ+aᵧbᵧ+a_zb_z";
addSolutionSteps(1,2026,'a',`
ג(2)~${dotProduct}~AE·AF=((u+w)/2)·((u+2v)/3)
ד(1)~‖a‖²=a·a~‖AF‖²=((u+2v)/3)·((u+2v)/3)=(6²+4·(−18)+4·6²)/9
`);
addSolutionSteps(1,2026,'w',`
ד~${dotProduct}~PM·CM=(u/2+v+w/4)·(w−u/2)
ה(1)~‖a‖²=a·a~‖PM‖²=(8/2)²+10²+(12/4)²+2·(1/2)·40
`);
addSolutionSteps(1,2025,'a',`
ב(1)~${dotProduct}~AM·ED=((u+v+w)/3)·((u+v)/2−w)=(12²)/6+(12²)/6−(12²)/3
ב(2)~${dotProduct}~AM·BC=((u+v+w)/3)·(v−u)
`);
addSolutionSteps(1,2025,'w',`
ב(1)~${dotProduct}~AP·MP=(v+w/3)·(−u+v/2−w/6)=(8²)/2−(24²)/18
ד~cos θ=[[a·b|‖a‖·‖b‖]]~cos θ=[[32|√((−4)²+(−24)²+(−4)²)·√(4²+0²+(−12)²)]]
`);
addSolutionSteps(1,2024,'b',`
א(2)~${dotProduct}~AM·CE=((u+v+2w)/3)·(w−u−v)
`);
