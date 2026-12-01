// Deplorable agent console
const traceEl = document.getElementById('trace');
const demoTraceEl = document.getElementById('demo-trace');
const runDemoBtn = document.getElementById('runDemo');

let agentState = {
  goal: null,
  plan: [],
  currentStep: 0
};

function addTraceLine(tag, content, code = null) {
  const line = document.createElement('div');
  line.className = 'trace-line';
  line.innerHTML = `
    <span class="trace-tag">[${tag}]</span>
    ${code ? `<span class="trace-content">${content}<br><span class="trace-code">${code}</span></span>` : `<span class="trace-content">${content}</span>`}
  `;
  traceEl.appendChild(line);
  traceEl.scrollTop = traceEl.scrollHeight;
}

function addDemoTraceLine(tag, content, code = null) {
  const line = document.createElement('div');
  line.className = 'trace-line';
  line.innerHTML = `
    <span class="trace-tag">[${tag}]</span>
    ${code ? `<span class="trace-content">${content}<br><span class="trace-code">${code}</span></span>` : `<span class="trace-content">${content}</span>`}
  `;
  demoTraceEl.appendChild(line);
  demoTraceEl.scrollTop = demoTraceEl.scrollHeight;
}

function simulateDelay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runDemo() {
  if (!runDemoBtn) return;
  
  // Reset
  demoTraceEl.innerHTML = '';
  agentState = { goal: null, plan: [], currentStep: 0 };
  
  addDemoTraceLine('SYSTEM', 'Agent initialized', 'state: active');
  await simulateDelay(300);
  
  addDemoTraceLine('GOALS', 'Received goal: find current weather');
  await simulateDelay(500);
  
  addDemoTraceLine('PLANNER', 'Planning path for: find current weather');
  await simulateDelay(400);
  
  addDemoTraceLine('PLANNER', 'Step 1: Search for weather API endpoint', 'tools: web_search');
  addDemoTraceLine('PLANNER', 'Step 2: Query weather service', 'tools: api_call');
  addDemoTraceLine('PLANNER', 'Step 3: Parse response and format location', 'tools: json_parse');
  await simulateDelay(600);
  
  agentState.plan = ['search', 'query', 'parse'];
  agentState.goal = 'find current weather';
  agentState.currentStep = 0;
  
  // Execute
  addDemoTraceLine('RUNNER', `Executing step 1: ${agentState.plan[0]}`, 'status: running');
  await simulateDelay(500);
  
  addDemoTraceLine('TOOL', 'web_search("current weather")', 'results: 1');
  await simulateDelay(400);
  
  addDemoTraceLine('TOOL', 'Found: https://api.open-meteo.com/v1/forecast', 'location: auto');
  await simulateDelay(300);
  
  addDemoTraceLine('GOVERNOR', 'Step 1 complete: location identified');
  agentState.currentStep = 1;
  await simulateDelay(400);
  
  addDemoTraceLine('RUNNER', `Executing step 2: ${agentState.plan[1]}`, 'status: running');
  await simulateDelay(500);
  
  addDemoTraceLine('TOOL', 'GET /v1/forecast?latitude=51.5&longitude=-0.1', '200 OK');
  await simulateDelay(400);
  
  addDemoTraceLine('RESPONSE', '{"temperature": 22, "weathercode": 0, "windspeed": 12}', 'parsed');
  await simulateDelay(300);
  
  addDemoTraceLine('GOVERNOR', 'Step 2 complete: data retrieved');
  agentState.currentStep = 2;
  await simulateDelay(400);
  
  addDemoTraceLine('RUNNER', `Executing step 3: ${agentState.plan[2]}`, 'status: running');
  await simulateDelay(500);
  
  addDemoTraceLine('VERIFIER', 'Weather data validated', 'temperature: 22°C, condition: clear');
  await simulateDelay(400);
  
  addDemoTraceLine('GOVERNOR', 'Step 3 complete: data formatted');
  await simulateDelay(300);
  
  addDemoTraceLine('COMPLETE', 'Goal achieved: Weather forecast ready', 'output: {location: "London", temperature: "22°C", condition: "Clear"}');
}

// Initialize main console
addTraceLine('SYSTEM', 'Deplorable agent online');
addTraceLine('PLANNER', 'Ready to receive goals');
addTraceLine('VERIFIER', 'Verification checks enabled');

// Event listeners
if (runDemoBtn) {
  runDemoBtn.addEventListener('click', runDemo);
}

document.getElementById('contactForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  const name = this.name.value;
  const email = this.email.value;
  
  addTraceLine('NOTIFICATION', `Thank you, ${name}! Will contact you at ${email} soon.`);
  this.reset();
});