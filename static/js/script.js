document.addEventListener('DOMContentLoaded', () => {
    // 1. Intersection Observer for Fade-in effects
    const fadeElements = document.querySelectorAll('.fade-in');
    
    const appearOptions = {
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    };

    const appearOnScroll = new IntersectionObserver(function(entries, observer) {
        entries.forEach(entry => {
            if (!entry.isIntersecting) {
                return;
            } else {
                entry.target.classList.add('appear');
                
                // If it's a stat card, trigger counter animation
                if(entry.target.classList.contains('stat-card')) {
                    const counter = entry.target.querySelector('.counter');
                    if (counter && !counter.classList.contains('counted')) {
                        animateCounter(counter);
                        counter.classList.add('counted');
                    }
                }
                
                observer.unobserve(entry.target);
            }
        });
    }, appearOptions);

    fadeElements.forEach(el => {
        appearOnScroll.observe(el);
    });

    // 2. Counter Animation Function
    function animateCounter(counterElement) {
        const target = +counterElement.getAttribute('data-target');
        const duration = 2000; // ms
        const step = target / (duration / 16); // 60fps
        
        let current = 0;
        
        const updateCounter = () => {
            current += step;
            if (current < target) {
                counterElement.innerText = Math.ceil(current);
                requestAnimationFrame(updateCounter);
            } else {
                counterElement.innerText = target;
            }
        };
        
        updateCounter();
    }

    // 3. Mouse move effect for dashboard mockup (subtle 3D parallax)
    const hero = document.getElementById('hero');
    const mockup = document.querySelector('.dashboard-mockup');

    if (hero && mockup) {
        hero.addEventListener('mousemove', (e) => {
            const xAxis = (window.innerWidth / 2 - e.pageX) / 50;
            const yAxis = (window.innerHeight / 2 - e.pageY) / 50;
            
            mockup.style.transform = `rotateY(${xAxis - 15}deg) rotateX(${yAxis + 10}deg)`;
        });

        hero.addEventListener('mouseleave', () => {
            mockup.style.transform = `rotateY(-15deg) rotateX(10deg)`;
        });
    }

    // 4. Initial trigger for elements already in view
    setTimeout(() => {
        fadeElements.forEach(el => {
            const rect = el.getBoundingClientRect();
            if(rect.top < window.innerHeight) {
                el.classList.add('appear');
                if(el.classList.contains('stat-card')) {
                    const counter = el.querySelector('.counter');
                    if (counter && !counter.classList.contains('counted')) {
                        animateCounter(counter);
                        counter.classList.add('counted');
                    }
                }
            }
        });
    }, 100);

    // 5. Interactive Buttons & Toast Notifications
    const interactiveBtns = document.querySelectorAll('.interactive-btn');
    const toastContainer = document.getElementById('toast-container');

    function showToast(message) {
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.innerHTML = `<i class="fas fa-check-circle"></i> <span>${message}</span>`;
        
        toastContainer.appendChild(toast);
        
        // Trigger animation
        setTimeout(() => toast.classList.add('show'), 10);
        
        // Remove after 3 seconds
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400); // Wait for transition out
        }, 3000);
    }

    interactiveBtns.forEach(btn => {
        if (!btn.id && !btn.hasAttribute('onclick')) {
            btn.addEventListener('click', function() {
                const message = this.getAttribute('data-message') || "Action executed!";
                showToast(message);
            });
        }
    });

    // 6. Dataset Upload and Dynamic Chart generation
    const fileInput = document.getElementById('dataset-upload');
    const chartCtx = document.getElementById('dynamicChart');
    let currentChart = null;

    if (fileInput) {
        fileInput.addEventListener('change', async function(e) {
            const file = e.target.files[0];
            if (!file) return;

            showToast("Uploading dataset...");
            
            const formData = new FormData();
            formData.append('dataset', file);

            try {
                const response = await fetch('/upload', {
                    method: 'POST',
                    body: formData
                });
                
                const data = await response.json();
                
                if (response.ok && data.success) {
                    showToast("Dataset analyzed successfully!");
                    
                    // Save latest global payload for the report generator
                    window.latestAnalyticsData = data;
                    
                    // Update specialized IT KPI stats
                    document.getElementById('stat-kpi-1').innerHTML = `<strong>${data.kpi_1_label}:</strong><br>${data.kpi_1_val}`;
                    document.getElementById('stat-kpi-2').innerHTML = `<strong>${data.kpi_2_label}:</strong><br>${data.kpi_2_val}`;
                    document.getElementById('stat-kpi-3').innerHTML = `<strong>${data.kpi_3_label}:</strong><br>${data.kpi_3_val}`;

                    // Hide placeholder, show canvas
                    document.getElementById('chart-placeholder').style.display = 'none';
                    chartCtx.style.display = 'block';

                    // Destroy old chart if exists
                    if (currentChart) {
                        currentChart.destroy();
                    }

                    // Render new Chart.js
                    if (data.chart_data) {
                        currentChart = new Chart(chartCtx, {
                            type: 'bar',
                            data: {
                                labels: data.chart_data.labels,
                                datasets: [{
                                    label: `Distribution of ${data.chart_data.label}`,
                                    data: data.chart_data.data,
                                    backgroundColor: 'rgba(96, 165, 250, 0.8)',
                                    borderColor: 'rgba(59, 130, 246, 1)',
                                    borderWidth: 1,
                                    borderRadius: 4
                                }]
                            },
                            options: {
                                responsive: true,
                                maintainAspectRatio: false,
                                scales: {
                                    y: {
                                        beginAtZero: true,
                                        grid: { color: 'rgba(255,255,255,0.1)' },
                                        ticks: { color: '#f8fafc' }
                                    },
                                    x: {
                                        grid: { color: 'rgba(255,255,255,0.1)' },
                                        ticks: { color: '#f8fafc' }
                                    }
                                },
                                plugins: {
                                    legend: { labels: { color: '#f8fafc' } }
                                }
                            }
                        });
                    }
                } else {
                    showToast(data.error || "Failed to analyze dataset");
                }
            } catch (err) {
                console.error(err);
                showToast("Network error uploading dataset.");
            }
            
            // reset file input
            fileInput.value = '';
        });
    }

    // 7. Generate Report Functionality
    const generateReportBtn = document.getElementById('generate-report-btn');
    if (generateReportBtn) {
        generateReportBtn.addEventListener('click', function() {
            showToast("Generating Executive Report...");
            
            let reportContent = "IT PROCESS AUTOMATION & ANALYTICS - EXECUTIVE SUMMARY\n";
            reportContent += "====================================================\n\n";
            
            if (!window.latestAnalyticsData) {
                // Unlock report generation by forcing sample analytics if no file was uploaded
                window.latestAnalyticsData = {
                    filename: "Simulated_IT_Metrics.csv",
                    kpi_1_label: "Avg Cycle Time", kpi_1_val: "3.2 Days",
                    kpi_2_label: "Cycle Reduction", kpi_2_val: "60%",
                    kpi_3_label: "SLA Breaches", kpi_3_val: "0",
                    chart_data: {
                        label: 'Tickets by Department',
                        labels: ['Helpdesk', 'Network', 'Infrastructure', 'Applications'],
                        data: [45, 12, 18, 25]
                    }
                };
                showToast("Generating generic simulated report...");
            }
            
            const data = window.latestAnalyticsData;
            reportContent += `Source File: ${data.filename}\n\n`;
            reportContent += `-- KEY PERFORMANCE INDICATORS --\n`;
            reportContent += `${data.kpi_1_label}: ${data.kpi_1_val}\n`;
            reportContent += `${data.kpi_2_label}: ${data.kpi_2_val}\n`;
            reportContent += `${data.kpi_3_label}: ${data.kpi_3_val}\n\n`;
            
            if (data.chart_data) {
                reportContent += `-- ${data.chart_data.label.toUpperCase()} --\n`;
                for (let i = 0; i < data.chart_data.labels.length; i++) {
                    reportContent += `${data.chart_data.labels[i]}: ${data.chart_data.data[i]}\n`;
                }
            }
            reportContent += "\nNote: Report is fully unlocked and dynamically accessible to all business teams.";
            
            // Open Report Modal instantly instead of downloading
            document.getElementById('report-text').innerText = reportContent;
            document.getElementById('report-modal').classList.add('active');
            
            // Link the close button
            document.getElementById('close-modal-btn').onclick = function() {
                document.getElementById('report-modal').classList.remove('active');
            };
        });
    }
});
