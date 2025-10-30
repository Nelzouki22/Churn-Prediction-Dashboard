class ChurnDashboard {
    constructor() {
        this.charts = {};
        this.init();
    }

    init() {
        this.loadData();
        this.setupEventListeners();
        this.startAutoRefresh();
    }

    async loadData() {
        try {
            this.showLoading();
            
            const response = await fetch('/api/data');
            const data = await response.json();
            
            if (data.success) {
                this.renderDashboard(data);
            } else {
                this.showError(data.error);
            }
        } catch (error) {
            this.showError('Failed to load data: ' + error.message);
        }
    }

    renderDashboard(data) {
        this.updateKPIs(data);
        this.renderCharts(data);
        this.updateLastUpdated(data.timestamp);
        this.hideLoading();
    }

    updateKPIs(data) {
        // تحديث بطاقات المؤشرات الرئيسية
        document.getElementById('avgChurnProb').textContent = (data.avg_churn_prob * 100).toFixed(2) + '%';
        document.getElementById('highRiskCustomers').textContent = data.high_risk_customers.toLocaleString();
        
        // حساب إجمالي العملاء
        const totalCustomers = data.high_risk_by_state.reduce((sum, state) => sum + state.high_risk, 0);
        document.getElementById('totalAnalyzed').textContent = totalCustomers.toLocaleString();
    }

    renderCharts(data) {
        this.renderChurnByState(data.churn_by_state);
        this.renderHighRiskByState(data.high_risk_by_state);
        this.renderRiskDistribution(data.high_risk_by_state);
    }

    renderChurnByState(churnData) {
        const traces = [{
            x: churnData.map(item => item.state),
            y: churnData.map(item => item.churn_rate * 100),
            type: 'bar',
            marker: {
                color: churnData.map(item => 
                    item.churn_rate > 0.3 ? '#e74c3c' : 
                    item.churn_rate > 0.15 ? '#f39c12' : '#27ae60'
                )
            },
            hovertemplate: '<b>%{x}</b><br>Churn Rate: %{y:.2f}%<extra></extra>'
        }];

        const layout = {
            title: {
                text: 'Churn Rate by State',
                font: { size: 18, color: '#2c3e50' }
            },
            xaxis: {
                title: 'State',
                tickangle: -45
            },
            yaxis: {
                title: 'Churn Rate (%)',
                ticksuffix: '%'
            },
            plot_bgcolor: 'rgba(0,0,0,0)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { family: 'Segoe UI, sans-serif' }
        };

        Plotly.newPlot('churnByStateChart', traces, layout, { responsive: true });
    }

    renderHighRiskByState(riskData) {
        const traces = [{
            x: riskData.map(item => item.state),
            y: riskData.map(item => item.high_risk),
            type: 'bar',
            marker: {
                color: '#3498db',
                opacity: 0.8
            },
            hovertemplate: '<b>%{x}</b><br>High Risk Customers: %{y}<extra></extra>'
        }];

        const layout = {
            title: {
                text: 'High Risk Customers by State',
                font: { size: 18, color: '#2c3e50' }
            },
            xaxis: {
                title: 'State',
                tickangle: -45
            },
            yaxis: {
                title: 'Number of Customers'
            },
            plot_bgcolor: 'rgba(0,0,0,0)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            font: { family: 'Segoe UI, sans-serif' }
        };

        Plotly.newPlot('highRiskByStateChart', traces, layout, { responsive: true });
    }

    renderRiskDistribution(riskData) {
        const total = riskData.reduce((sum, item) => sum + item.high_risk, 0);
        const highRiskPercentage = (riskData.reduce((sum, item) => sum + item.high_risk, 0) / total * 100).toFixed(1);

        const traces = [{
            values: [highRiskPercentage, 100 - highRiskPercentage],
            labels: ['High Risk', 'Low Risk'],
            type: 'pie',
            marker: {
                colors: ['#e74c3c', '#27ae60']
            },
            textinfo: 'label+percent',
            insidetextorientation: 'radial',
            hovertemplate: '<b>%{label}</b><br>Percentage: %{percent}<extra></extra>'
        }];

        const layout = {
            title: {
                text: 'Risk Distribution',
                font: { size: 18, color: '#2c3e50' }
            },
            plot_bgcolor: 'rgba(0,0,0,0)',
            paper_bgcolor: 'rgba(0,0,0,0)',
            showlegend: false,
            font: { family: 'Segoe UI, sans-serif' }
        };

        Plotly.newPlot('riskDistributionChart', traces, layout, { responsive: true });
    }

    setupEventListeners() {
        // زر التحديث
        document.getElementById('refreshBtn').addEventListener('click', () => {
            this.refreshData();
        });

        // إعادة تحجيم الرسوم البيانية عند تغيير حجم النافذة
        window.addEventListener('resize', () => {
            Object.values(this.charts).forEach(chart => {
                Plotly.Plots.resize(chart);
            });
        });
    }

    async refreshData() {
        const btn = document.getElementById('refreshBtn');
        const originalText = btn.innerHTML;
        
        btn.innerHTML = '<i class="fas fa-sync-alt fa-spin"></i> Refreshing...';
        btn.disabled = true;

        try {
            await this.loadData();
            
            // إظهار رسالة نجاح
            this.showNotification('Data refreshed successfully!', 'success');
        } catch (error) {
            this.showNotification('Failed to refresh data', 'error');
        } finally {
            btn.innerHTML = originalText;
            btn.disabled = false;
        }
    }

    startAutoRefresh() {
        // تحديث تلقائي كل 5 دقائق
        setInterval(() => {
            this.loadData();
        }, 300000); // 5 دقائق
    }

    updateLastUpdated(timestamp) {
        const date = new Date(timestamp);
        document.getElementById('lastUpdated').textContent = 
            `Last updated: ${date.toLocaleString()}`;
    }

    showLoading() {
        document.getElementById('loading').style.display = 'flex';
        document.getElementById('dashboardContent').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loading').style.display = 'none';
        document.getElementById('dashboardContent').style.display = 'block';
    }

    showError(message) {
        this.hideLoading();
        this.showNotification(message, 'error');
    }

    showNotification(message, type = 'info') {
        // إنشاء إشعار مؤقت
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check' : 'exclamation-triangle'}"></i>
            ${message}
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 5000);
    }
}

// تهيئة Dashboard عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', () => {
    new ChurnDashboard();
});