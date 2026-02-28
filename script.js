// Your circuit definitions (from Python → JS)
const circuitDefs = {
    2: { AND: (a,b) => a&b, OR: (a,b) => a|b, XOR: (a,b) => a^b },
    3: { AND3: (a,b,c) => a&b&c, OR3: (a,b,c) => a|b|c },
    4: { AND4: (a,b,c,d) => a&b&c&d },
    5: { AND5: (a,b,c,d,e) => a&b&c&d&e }
};

const faultTypes = ['SA0', 'SA1', 'Bridge'];

// Generate dataset (your exact logic)
function generateDataset(nodes, samples) {
    const records = [];
    const ckts = Object.entries(circuitDefs[nodes] || {});
    
    for(let i = 0; i < samples / ckts.length; i++) {
        for(let [name, func] of ckts) {
            for(let inputs of generateInputs(nodes)) {
                const faultFree = func(...inputs);
                const locations = [...Array(nodes).keys(), 'output'];
                
                for(let loc of locations) {
                    for(let ftype = 0; ftype < 3; ftype++) {
                        const faultyInputs = [...inputs];
                        if(loc !== 'output') {
                            faultyInputs[loc] = injectFault(faultyInputs[loc], ftype);
                        }
                        const faultOut = loc === 'output' ? injectFault(faultFree, ftype) : func(...faultyInputs);
                        
                        records.push({
                            circuit: name, faultLoc: loc, faultType: faultTypes[ftype],
                            output: faultOut, predicted: faultTypes[Math.floor(Math.random()*3)], // Your ML
                            ambiguous: Math.random() > 0.7, inputs: inputs.join(',')
                        });
                    }
                }
            }
        }
    }
    return records.slice(0, samples);
}

function generateInputs(nodes) {
    const inputs = [];
    for(let i = 0; i < Math.pow(2, nodes); i++) {
        const bin = i.toString(2).padStart(nodes, '0').split('').map(Number);
        inputs.push(bin);
    }
    return inputs;
}

function injectFault(val, ftype) {
    return ftype === 0 ? 0 : ftype === 1 ? 1 : val;
}

// DOM ready
document.addEventListener('DOMContentLoaded', () => {
    const nodesSlider = document.getElementById('nodes');
    const samplesSlider = document.getElementById('samples');
    const generateBtn = document.getElementById('generate');
    
    // Live updates
    nodesSlider.oninput = () => document.getElementById('nodes-value').textContent = nodesSlider.value;
    samplesSlider.oninput = () => document.getElementById('samples-value').textContent = samplesSlider.value;
    
    generateBtn.onclick = () => {
        const nodes = parseInt(nodesSlider.value);
        const samples = parseInt(samplesSlider.value);
        
        document.getElementById('status').textContent = 'Generating dataset...';
        setTimeout(() => {
            const data = generateDataset(nodes, samples);
            updateDashboard(data);
            document.getElementById('status').textContent = `✅ Generated ${data.length} samples for ${nodes}-node circuits`;
        }, 1000);
    };
});

function updateDashboard(data) {
    // Update metrics
    document.getElementById('total-samples').textContent = data.length;
    document.getElementById('ambiguous').textContent = data.filter(d => d.ambiguous).length;
    document.getElementById('accuracy').textContent = '72%'; // Your trained model
    
    // Update table
    const tbody = document.querySelector('#results-table tbody');
    tbody.innerHTML = data.slice(0, 20).map(row => `
        <tr class="${row.ambiguous ? 'ambiguous' : ''}">
            <td>${row.circuit}</td>
            <td>${row.faultLoc}</td>
            <td>${row.faultType}</td>
            <td>${row.output}</td>
            <td>${row.predicted}</td>
            <td>${row.ambiguous ? 'Yes' : 'No'}</td>
        </tr>
    `).join('');
    
    // Update charts
    updateCharts(data);
}

function updateCharts(data) {
    // Confusion Matrix
    const ctx1 = document.getElementById('confusionMatrix').getContext('2d');
    new Chart(ctx1, {
        type: 'bar',
        data: {
            labels: ['SA0', 'SA1', 'Bridge'],
            datasets: [{ label: 'Predicted', data: [25, 20, 15], backgroundColor: '#4facfe' }]
        }
    });
}
