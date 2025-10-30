from flask import Flask, render_template, jsonify, request
from data import calc_data
import json
from datetime import datetime

app = Flask(__name__)

@app.route('/')
def home():
    try:
        avg_churn_prob, high_risk_customers, churn_rate_by_state, high_risk_by_state = calc_data()
        
        # تحويل البيانات لتكون جاهزة للرسوم البيانية
        states = churn_rate_by_state['state'].tolist()
        churn_rates = churn_rate_by_state['churn_rate'].tolist()
        high_risks = high_risk_by_state['high_risk'].tolist()
        
        return render_template("index.html", 
                           avg_churn_prob=round(avg_churn_prob, 4),
                           high_risk_customers=high_risk_customers,
                           states=json.dumps(states),
                           churn_rates=json.dumps(churn_rates),
                           high_risks=json.dumps(high_risks),
                           last_updated=datetime.now().strftime("%Y-%m-%d %H:%M:%S")
                           )
    except Exception as e:
        return render_template("index.html", error=str(e))

@app.route('/api/data')
def api_data():
    """API endpoint للبيانات"""
    try:
        avg_churn_prob, high_risk_customers, churn_rate_by_state, high_risk_by_state = calc_data()
        return jsonify({
            'success': True,
            'avg_churn_prob': round(avg_churn_prob, 4),
            'high_risk_customers': high_risk_customers,
            'churn_by_state': churn_rate_by_state.to_dict('records'),
            'high_risk_by_state': high_risk_by_state.to_dict('records'),
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

@app.route('/api/refresh')
def refresh_data():
    """تحديث البيانات"""
    try:
        # يمكن إضافة منطق تحديث البيانات هنا
        return jsonify({'success': True, 'message': 'Data refreshed successfully'})
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)})

if __name__ == "__main__":
    app.run(debug=True, host='0.0.0.0', port=5000)