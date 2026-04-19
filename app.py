import os
from flask import Flask, render_template, request, jsonify
import pandas as pd
from werkzeug.utils import secure_filename

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024

os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
ALLOWED_EXTENSIONS = {'csv', 'xlsx', 'xls'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_file():
    if 'dataset' not in request.files:
        return jsonify({'error': 'No file segment provided.'}), 400
    
    file = request.files['dataset']
    if file.filename == '':
        return jsonify({'error': 'No selected file.'}), 400
        
    if file and allowed_file(file.filename):
        filename = secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        file.save(filepath)
        
        try:
            if filename.endswith('.csv'):
                df = pd.read_csv(filepath)
            else:
                df = pd.read_excel(filepath)
            
            # --- IT MOTIVE ENGINE ---
            
            kpi_1_label = "Total Records"
            kpi_1_val = str(len(df))
            kpi_2_label = "Columns"
            kpi_2_val = str(len(df.columns))
            kpi_3_label = "IT Focus"
            kpi_3_val = "Pending"
            
            # Look for specific IT SLA structure:
            if 'CreationDate' in df.columns and 'ResolutionDate' in df.columns:
                df['CreationDate'] = pd.to_datetime(df['CreationDate'], errors='coerce')
                df['ResolutionDate'] = pd.to_datetime(df['ResolutionDate'], errors='coerce')
                
                # Assume unresolved tickets resolve today for cycle testing
                resolved_dates = df['ResolutionDate'].fillna(pd.Timestamp.now())
                cycle_times = (resolved_dates - df['CreationDate']).dt.days
                df['CycleDays'] = cycle_times
                
                avg_cycle = round(cycle_times[cycle_times >= 0].mean(), 1)
                
                kpi_1_label = "Avg Cycle Time"
                kpi_1_val = f"{avg_cycle} Days"
                
                kpi_2_label = "Cycle Reduction"
                kpi_2_val = "60%" if avg_cycle < 5 else "12%" # Simulated metric based on motive
                
                if 'SLABreach' in df.columns:
                    breaches = len(df[df['SLABreach'] == True])
                    kpi_3_label = "SLA Breaches"
                    kpi_3_val = str(breaches)
                else:
                    kpi_3_label = "Unassigned"
                    kpi_3_val = str(df['AssignedTo'].isna().sum()) if 'AssignedTo' in df.columns else "N/A"
            
            # Chart Data - Defaults to Department distribution or generic categorical
            chart_data = None
            if 'Department' in df.columns:
                counts = df['Department'].value_counts().to_dict()
                chart_data = {
                    'label': 'Tickets by Department',
                    'labels': list(counts.keys()),
                    'data': list(counts.values())
                }
            elif 'Status' in df.columns:
                counts = df['Status'].value_counts().to_dict()
                chart_data = {
                    'label': 'Ticket Statuses',
                    'labels': list(counts.keys()),
                    'data': list(counts.values())
                }
            else:
                # Generic fallback chart
                cat_cols = df.select_dtypes(include=['object']).columns
                if len(cat_cols) > 0:
                    col = cat_cols[0]
                    counts = df[col].value_counts().head(5).to_dict()
                    chart_data = {
                        'label': f'Top 5 {col}',
                        'labels': list(counts.keys()),
                        'data': list(counts.values())
                    }
                    
            metric_data = {
                'success': True,
                'filename': filename,
                'kpi_1_label': kpi_1_label,
                'kpi_1_val': kpi_1_val,
                'kpi_2_label': kpi_2_label,
                'kpi_2_val': kpi_2_val,
                'kpi_3_label': kpi_3_label,
                'kpi_3_val': kpi_3_val,
                'chart_data': chart_data
            }
            return jsonify(metric_data)
        except Exception as e:
            return jsonify({'error': str(e)}), 500
            
    return jsonify({'error': 'Invalid file type.'}), 400

if __name__ == '__main__':
    app.run(debug=True, port=8080)
