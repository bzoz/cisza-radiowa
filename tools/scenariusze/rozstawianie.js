module.exports=async({js,zdj,mysz,sl,ekran})=>{
 await zdj('1-menu');
 await js(`document.querySelector('#graj').click()`);await sl(1500);
 // prawdziwe klikniecie: postaw silos pod Warszawa
 const q=await js(`Gra.rzut(Sym.vec(20,52))`);await mysz(q[0],q[1]);await sl(300);
 console.log('silosy po kliknieciu',await js(`Sym.W.u.filter(u=>u.d===Gra.gracz&&u.k==='silo').length`));
 await js(`document.querySelector('[data-a="staw:podwodne"]').click()`);await sl(500);await zdj('2-rozstawianie');
 await js(`document.querySelector('[data-a="auto"]').click()`);await sl(400);await zdj('3-rozstawione');
};
