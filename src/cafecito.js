// Usado en la portada y dentro del juego. El pago se confirma fuera del sitio.
const cuenta='b.senzio@senzio-tek.com'
const opciones=[20,40,100,200]
const palabras={
  es:{hola:'Ahí lo que guste cooperar, marchante.',aporte:'Tu aportación en pesos mexicanos (MXN)',otro:'Otra cantidad en pesos',para:'Destinatario en PayPal',nota:'Jugar es gratis. Si quieres apoyar el juego, revisa el monto y el destinatario antes de confirmar en PayPal.',seguir:'Continuar en PayPal'},
  en:{hola:'A little coffee goes a long way. Thank you!',aporte:'Your contribution in Mexican pesos (MXN)',otro:'Other amount in pesos',para:'PayPal recipient',nota:'The game is free. Contributions are optional. Check the amount and the recipient before confirming on PayPal.',seguir:'Continue to PayPal'},
  ja:{hola:'お気持ちだけで十分です。応援ありがとうございます！',aporte:'応援金額（メキシコペソ・MXN）',otro:'その他の金額（ペソ）',para:'PayPalの送金先',nota:'ゲームは無料です。ご支援は任意です。PayPalで確定する前に金額と送金先をご確認ください。',seguir:'PayPalに進む'}
}
export function formulario(lang='es'){
  const t=palabras[lang]||palabras.es
  return `<p class="saludo">${t.hola}</p>
  <form id="donar" action="https://www.paypal.com/cgi-bin/webscr" target="_blank" rel="noopener noreferrer" method="post">
    <input type="hidden" name="cmd" value="_donations">
    <input type="hidden" name="business" value="${cuenta}">
    <input type="hidden" name="currency_code" value="MXN">
    <input type="hidden" name="item_name" value="Apoyo voluntario a Metro Ciudad de México">
    <div class="coins">${opciones.map(n=>'<button type="button" data-amount="'+n+'" aria-pressed="false">$'+n+'</button>').join('')}</div>
    <label>${t.aporte}<input id="amount" name="amount" type="number" min="1" step="1" inputmode="numeric" required autocomplete="off" placeholder="${t.otro}"></label>
    <p>${t.para}<br><b>${cuenta}</b></p>
    <p class="aclaracion">${t.nota}</p>
    <button type="submit" class="primary">${t.seguir} ↗</button>
  </form>`
}
export function activarMonto(form){
  const monto=form.elements.amount
  const botones=[...form.querySelectorAll('[data-amount]')]
  const pintar=()=>botones.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.amount)===monto.valueAsNumber))
  for(const b of botones)b.onclick=()=>{monto.value=b.dataset.amount;pintar()}
  monto.oninput=pintar
  pintar()
}
