const LOCALITIES = {"Bengaluru":["BTM Layout","Hebbal","Indiranagar","Malleshwaram","Yelahanka"],"Chennai":["Anna Nagar","Nungambakkam","Sholinganallur","T Nagar","Velachery"],"Hyderabad":["Banjara Hills","Gachibowli","Hitech City","Jubilee Hills","Manikonda"],"Kolkata":["Ballygunge","Behala","Howrah","New Town","Salt Lake"],"Mumbai":["Andheri East","Bandra West","Lower Parel","Malad","Powai"],"New Delhi":["Chanakyapuri","Defence Colony","Greater Kailash","Lodhi Colony","Vasant Vihar"],"Pune":["Aundh","Baner","Hadapsar","Hinjewadi","Koregaon Park"]};

const OPTIONS = {
  city: Object.keys(LOCALITIES),
  property_type: ['Apartment', 'Builder Floor', 'Bungalow', 'Duplex', 'Flat', 'Independent House', 'Penthouse', 'Row House', 'Studio Apartment', 'Villa'],
  property_age: ['New', '0-1 Years', '1-3 Years', '3-5 Years', '5-10 Years', '10+ Years'],
  furnishing: ['Fully Furnished', 'Semi-Furnished', 'Unfurnished'],
  parking: ['Basement', 'Covered', 'Open'],
};
const AMENITIES = ['lift', 'power_backup', 'gym', 'swimming_pool', 'clubhouse', 'security', 'garden', 'gated_community'];
const NUMBERS = ['area_sqft', 'carpet_area_sqft', 'bedrooms', 'bathrooms', 'balconies', 'floor_number', 'total_floors'];

const $ = (id) => document.getElementById(id);
const form = $('form');
const field = (name) => form.elements[name];

for (const [name, values] of Object.entries(OPTIONS)) {
  field(name).append(...values.map((v) => new Option(v, v)));
}
field('city').value = 'Mumbai';

$('amenities').innerHTML = AMENITIES.map((a) => {
  const text = a.replaceAll('_', ' ');
  return `<label><input type="checkbox" name="${a}" checked><span>${text[0].toUpperCase() + text.slice(1)}</span></label>`;
}).join('');

function fillLocalities() {
  $('localities').replaceChildren(...LOCALITIES[field('city').value].map((l) => new Option(l, l)));
}

// The tower grows with total floors and lights up the chosen floor
function drawTower() {
  const total = Math.max(1, Math.min(60, Number(field('total_floors').value) || 1));
  const mine = Number(field('floor_number').value) || 0;
  const tower = $('tower');
  while (tower.children.length < total) {
    const floor = document.createElement('div');
    floor.className = 'floor';
    floor.style.setProperty('--i', tower.children.length);
    tower.append(floor);
  }
  while (tower.children.length > total) tower.lastChild.remove();
  [...tower.children].forEach((f, i) => f.classList.toggle('mine', i + 1 === Math.max(1, mine)));
  tower.style.height = `${Math.min(290, 40 + total * 4.2)}px`;
  $('caption').textContent = mine === 0 ? `Ground floor of ${total}` : `Floor ${mine} of ${total}`;
}

function countUp(target) {
  const start = performance.now();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function step(now) {
    const t = still ? 1 : Math.min(1, (now - start) / 900);
    $('price').textContent = `₹${(target * (1 - (1 - t) ** 3)).toFixed(2)} Cr`;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

function show(message, isError = false) {
  $('status').textContent = message;
  $('result').classList.toggle('error', isError);
  $('price').textContent = $('detail').textContent = '';
}

form.addEventListener('input', (e) => {
  if (e.target.name === 'city') {
    fillLocalities();
    field('locality').value = '';
  }
  drawTower();
  show('Press “Estimate price” to see the value.');
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  NUMBERS.forEach((n) => (data[n] = Number(data[n])));
  AMENITIES.forEach((a) => (data[a] = field(a).checked ? 'Yes' : 'No'));

  const button = form.querySelector('button');
  button.disabled = true;
  button.textContent = 'Estimating…';
  $('tower').classList.add('loading');
  show('Working out the price…');

  try {
    const response = await fetch('/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const body = await response.json();
    if (!response.ok) {
      throw new Error(body.detail.map((d) => d.msg.replace('Value error, ', '')).join('. '));
    }
    show('Estimated price');
    countUp(body.predicted_price_crore);
    $('detail').textContent = `₹${Math.round(body.predicted_price_inr).toLocaleString('en-IN')}`;
    $('result').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    show(`Could not estimate the price. ${error.message}`, true);
  } finally {
    button.disabled = false;
    button.textContent = 'Estimate price';
    $('tower').classList.remove('loading');
  }
});

fillLocalities();
drawTower();
