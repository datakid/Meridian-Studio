(function(M){
 const p=(id,label,value,min,max)=>({id,label,value,min,max}), l=(id,label,expr)=>({id,label,expr})
 M.studio.examples=[
 {title:'Wave interference',hint:'Combine two signals',axis:p('x','Time',6,0,10),inputs:[p('A','Amplitude',1.5,0,3),p('f','Frequency',1,0.2,3),p('p','Phase shift',1.2,0,6.28)],lines:[l('u','Wave A','A * sin(2 * f * x)'),l('v','Wave B','sin(3 * x + p)'),l('y','Combined','u + v')]},
 {title:'Compound growth',hint:'Solve for a savings goal',axis:p('t','Years',15,0,30),inputs:[p('P','Starting balance',5000,0,25000),p('r','Annual rate (%)',6,0,15),p('d','Yearly deposit',1000,0,5000)],lines:[l('a','Deposits','P + d*t'),l('b','Interest','total - a'),l('total','Balance','P*(1+r/100)^t + if(r = 0, d*t, d*((1+r/100)^t-1)/(r/100))')]},
 {title:'Break-even point',hint:'Find where profit reaches zero',axis:p('x','Units',120,0,200),inputs:[p('P','Sale price',30,5,60),p('c','Unit cost',12,0,40),p('b','Fixed cost',1500,0,5000)],lines:[l('r','Revenue','P*x'),l('s','Cost','b + c*x'),l('y','Profit','r - s')]},
 {title:'Tiered pricing',hint:'Apply a conditional discount',axis:p('x','Quantity',75,0,150),inputs:[p('p','Unit price',10,1,30),p('n','Threshold',50,1,100),p('d','Discount (%)',20,0,80)],lines:[l('a','List price','p*x'),l('b','Savings','if(x >= n, a*d/100, 0)'),l('y','Total','a-b')]},
 {title:'Garden area',hint:'Maximize area with a fixed perimeter',axis:p('x','Width',12,0,40),inputs:[p('P','Fence length',80,10,100)],lines:[l('L','Length','max(0, P/2-x)'),l('y','Area','x*L')]}
 ]
})(window.M)