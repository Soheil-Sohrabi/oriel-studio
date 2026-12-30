<script setup>
import { ref, computed, onMounted, onBeforeUnmount, reactive } from 'vue';
import { heroBlob, gallery } from './scenes.js';

const WORK = [
  { id: 'perfume', scene: 'perfume', cat: 'Product', title: 'Nocturne eau de parfum', client: 'Maison Ilse', note: 'Launch stills and a 12-second loop for a glass bottle that did not exist yet.' },
  { id: 'watch', scene: 'watch', cat: 'Product', title: 'Meridian 38 chronograph', client: 'Fellwood Watches', note: 'Real-time configurator model, accurate to 0.1 mm from the CAD files.' },
  { id: 'creature', scene: 'creature', cat: 'Character', title: 'Pip, the app mascot', client: 'Brightloop', note: 'Character sheet, 40 poses and a rig the client\'s team animates in-house.' },
  { id: 'arches', scene: 'arches', cat: 'Spaces', title: 'Colonnade showroom', client: 'Studio Vane Architects', note: 'Walkthrough of a showroom before planning approval, rendered at dusk and noon.' },
  { id: 'headphones', scene: 'headphones', cat: 'Product', title: 'Halo wireless headphones', client: 'Arc Audio', note: 'Exploded-view animation for the Kickstarter page, 1.2M views.' },
  { id: 'knot', scene: 'knot', cat: 'Spaces', title: 'Iridescent installation', client: 'Digbeth Light Festival', note: 'A 6-metre projection piece built from one looping chrome form.' },
];
const CATS = ['All', 'Product', 'Character', 'Spaces'];
const cat = ref('All');
const shown = computed(() => (cat.value === 'All' ? WORK : WORK.filter(w => w.cat === cat.value)));
const open = ref(null);

const SERVICES = [
  { t: 'Product CGI', p: 'from £1,800', d: 'Photoreal stills and turntables from your CAD, sketches or a sample. No studio hire, no reshoots.' },
  { t: 'Character design', p: 'from £2,400', d: 'Mascots and game characters, from first sketch to a clean rig your animators can use.' },
  { t: 'Spaces and architecture', p: 'from £3,200', d: 'Interiors and buildings rendered before they are built, for planning, sales and fundraising.' },
  { t: 'Motion and loops', p: 'from £950', d: 'Short animated loops for launches, socials and product pages, delivered in every aspect ratio.' },
];

const blobCanvas = ref(null), galCanvas = ref(null), grid = ref(null);
let stopBlob, stopGal;
onMounted(() => {
  stopBlob = heroBlob(blobCanvas.value);
  stopGal = gallery(galCanvas.value, () => grid.value ? grid.value.querySelectorAll('[data-scene]') : [], () => (document.querySelector('.nav')?.getBoundingClientRect().bottom || 0));
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add('in')), { threshold: 0.2 });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));
  addEventListener('scroll', onScroll, { passive: true });
});
onBeforeUnmount(() => { stopBlob?.(); stopGal?.(); removeEventListener('scroll', onScroll); });
const scrolled = ref(false);
function onScroll() { scrolled.value = scrollY > 20; }

// project brief form
const f = reactive({ name: '', email: '', type: 'Product CGI', budget: '£2k–£5k', when: '', brief: '' });
const err = ref(''), sent = ref(null);
const minDate = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
function submit() {
  if (!f.name.trim()) return (err.value = 'Please add your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return (err.value = 'That email address looks incomplete.');
  if (f.brief.trim().length < 20) return (err.value = 'Two or three sentences about the project help us quote. At least 20 characters.');
  if (f.when && f.when < minDate) return (err.value = 'We need at least a week. Pick a date from ' + new Date(minDate).toLocaleDateString('en-GB') + '.');
  err.value = '';
  const code = 'OR-' + Math.random().toString(36).slice(2, 7).toUpperCase();
  const all = JSON.parse(localStorage.getItem('oriel-briefs') || '[]');
  all.push({ ref: code, ...f, at: Date.now() }); localStorage.setItem('oriel-briefs', JSON.stringify(all));
  sent.value = { ref: code, name: f.name.split(' ')[0] };
  Object.assign(f, { name: '', email: '', brief: '', when: '' });
}
</script>

<template>
  <a class="skip" href="#main">Skip to content</a>
  <canvas ref="galCanvas" class="gal-canvas" aria-hidden="true"></canvas>
  <header class="nav" :class="{ solid: scrolled }">
    <a href="#top" class="logo">Oriel<sup>®</sup></a>
    <nav aria-label="Main"><a href="#work">Portfolio</a><a href="#about">About</a><a href="#services">Services</a><a href="#process">Process</a><a href="#contact">Contact</a></nav>
    <a href="#contact" class="pill">Hire us →</a>
  </header>

  <main id="main">
    <section class="hero" id="top">
      <div class="glow" aria-hidden="true"></div>
      <canvas ref="blobCanvas" class="blob" aria-hidden="true"></canvas>
      <div class="hero-in">
        <p class="badge"><img src="/img/owen.webp" alt="" width="24" height="24"> 3D studio · Digbeth, Birmingham</p>
        <h1>Crafting photorealistic<br>3D worlds</h1>
        <p class="sub">Cinematic CGI, product visualisation and character design for brands that need to show something before it exists.</p>
        <div class="ctas"><a class="btn" href="#work">View portfolio</a><a class="btn alt" href="#contact">Start a project</a></div>
      </div>
      <ul class="facts">
        <li><span aria-hidden="true">◷</span> 8 years in practice</li>
        <li><span aria-hidden="true">▣</span> 214 projects delivered</li>
        <li><span aria-hidden="true">✦</span> 57 returning clients</li>
      </ul>
    </section>

    <section class="work" id="work">
      <div class="wrap">
        <div class="head">
          <h2>Selected work</h2>
          <div class="tabs" role="tablist" aria-label="Filter work">
            <button v-for="c in CATS" :key="c" role="tab" :aria-selected="cat === c" @click="cat = c">{{ c }}</button>
          </div>
        </div>
        <p class="hint">Every piece below is a live 3D model. Hover to spin it faster.</p>
        <div ref="grid"><TransitionGroup tag="div" name="cards" class="grid">
          <article v-for="w in shown" :key="w.id" class="card">
            <button class="stage" :data-scene="w.scene" @click="open = w" :aria-label="`Open ${w.title}`"></button>
            <div class="meta"><span class="tag">{{ w.cat }}</span><h3>{{ w.title }}</h3><p>{{ w.client }}</p></div>
          </article>
        </TransitionGroup></div>
      </div>
    </section>

    <section class="about" id="about">
      <div class="wrap about-in rv">
        <img src="/img/owen.webp" alt="Owen Hale, founder of Oriel" width="480" height="480" loading="lazy">
        <div>
          <h2>A small studio that answers its own email</h2>
          <p>Oriel is Owen Hale and three freelance artists he has worked with for years. Owen spent six years lighting car commercials in London before setting up in Digbeth in 2018.</p>
          <p>Every project gets the same two people from brief to final frame, so nothing is lost in a handover.</p>
        </div>
      </div>
    </section>

    <section class="services" id="services">
      <div class="wrap">
        <h2>What we make</h2>
        <div class="svc">
          <article v-for="(s, i) in SERVICES" :key="s.t" class="rv" :style="{ transitionDelay: i * 80 + 'ms' }">
            <span class="n">0{{ i + 1 }}</span><h3>{{ s.t }}</h3><p>{{ s.d }}</p><b>{{ s.p }}</b>
          </article>
        </div>
      </div>
    </section>

    <section class="process" id="process">
      <div class="wrap">
        <h2>How a project runs</h2>
        <ol class="steps">
          <li class="rv"><b>Brief call</b><span>30 minutes. We agree what the images must do and where they will be used.</span></li>
          <li class="rv"><b>Grey-box</b><span>Within five days you approve the camera angles on untextured models.</span></li>
          <li class="rv"><b>Look development</b><span>Materials and light. Two rounds of changes are included.</span></li>
          <li class="rv"><b>Delivery</b><span>Final frames in every size you need, plus the source files.</span></li>
        </ol>
      </div>
    </section>

    <section class="contact" id="contact">
      <div class="wrap contact-in">
        <div>
          <h2>Tell us about the project</h2>
          <p class="sub">We reply within one working day with questions or a rough quote. Typical projects run three to six weeks.</p>
          <p class="mail">studio@oriel.example</p>
        </div>
        <div class="formcard">
          <div v-if="sent" class="ok" role="status">
            <h3>Thanks, {{ sent.name }}.</h3><p>Brief <b>{{ sent.ref }}</b> is with Owen. Expect a reply within one working day.</p>
            <button class="btn alt" @click="sent = null">Send another brief</button>
          </div>
          <form v-else @submit.prevent="submit" novalidate>
            <label>Name<input v-model="f.name" autocomplete="name"></label>
            <label>Email<input v-model="f.email" type="email" autocomplete="email"></label>
            <label>Service<select v-model="f.type"><option v-for="s in SERVICES" :key="s.t">{{ s.t }}</option></select></label>
            <label>Budget<select v-model="f.budget"><option>Under £2k</option><option>£2k–£5k</option><option>£5k–£15k</option><option>£15k+</option></select></label>
            <label class="full">Ideal delivery date<input v-model="f.when" type="date" :min="minDate"></label>
            <label class="full">Brief<textarea v-model="f.brief" rows="4" placeholder="What are we making, and where will it be seen?"></textarea></label>
            <p class="err full" role="alert">{{ err }}</p>
            <button class="btn full">Send brief</button>
          </form>
        </div>
      </div>
    </section>
  </main>

  <dialog class="modal" :open="!!open" v-if="open" @keydown.esc="open = null" aria-labelledby="mt">
    <div class="modal-in">
      <button class="x" @click="open = null" aria-label="Close">×</button>
      <span class="tag">{{ open.cat }} · {{ open.client }}</span>
      <h3 id="mt">{{ open.title }}</h3>
      <p>{{ open.note }}</p>
      <a class="btn" href="#contact" @click="open = null">Start a similar project</a>
    </div>
  </dialog>

  <footer class="foot">
    <div class="wrap">
      <p><b>Oriel</b> · Digbeth, Birmingham · studio@oriel.example</p>
      <p class="credit">Layout and portrait from <a href="https://www.figma.com/community/file/1568346209146994724" rel="noopener">“Gradient – 3D Studio Website”</a> by Oussama Jaafar, <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>. 3D models are built in code. Built by <a href="https://soheilsohrabi.com">Soheil Sohrabi</a>.</p>
    </div>
  </footer>
</template>
