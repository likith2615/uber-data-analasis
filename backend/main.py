import os
from datetime import datetime
from typing import Optional, List
from fastapi import FastAPI, Query, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
import pandas as pd
import io

# Import processor
from data_processor import UberDataProcessor

app = FastAPI(title="Uber Data Analytics API", version="1.0.0")

# Enable CORS for React frontend (port 3000 by default)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global data processor instance
processor = None

@app.on_event("startup")
def startup_event():
    global processor
    try:
        # Load from root directory
        processor = UberDataProcessor()
    except Exception as e:
        print(f"Error during startup data loading: {e}")
        print("Data processor will need to be initialized manually or via /upload.")

def get_processor():
    global processor
    if processor is None:
        raise HTTPException(
            status_code=503, 
            detail="Data processor is not initialized. Please ensure uber.csv is in the project root."
        )
    return processor

def parse_filters(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,  # comma-separated e.g. "8,9,10"
    months: Optional[str] = None   # comma-separated e.g. "1,2,3"
):
    filters = {}
    if start_date:
        filters['start_date'] = start_date
    if end_date:
        filters['end_date'] = end_date
    if min_passenger is not None:
        filters['min_passengers'] = min_passenger
    if max_passenger is not None:
        filters['max_passengers'] = max_passenger
    if min_fare is not None:
        filters['min_fare'] = min_fare
    if max_fare is not None:
        filters['max_fare'] = max_fare
    
    if hours:
        try:
            filters['hours'] = [int(h) for h in hours.split(',') if h.strip()]
        except ValueError:
            pass
            
    if months:
        try:
            filters['months'] = [int(m) for m in months.split(',') if m.strip()]
        except ValueError:
            pass
            
    return filters

@app.get("/")
def read_root():
    return {"status": "online", "message": "Uber Data Analytics API is running"}

@app.post("/upload")
def upload_dataset(file: UploadFile = File(...)):
    global processor
    try:
        # Save uploaded file as uber.csv in project root
        root_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        target_path = os.path.join(root_dir, "uber.csv")
        
        with open(target_path, "wb") as buffer:
            buffer.write(file.file.read())
            
        # Re-initialize processor
        processor = UberDataProcessor(csv_path=target_path)
        return {"status": "success", "message": f"Dataset uploaded and loaded successfully. {len(processor.df)} rows."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process uploaded file: {str(e)}")

@app.get("/dashboard")
def get_dashboard_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,
    months: Optional[str] = None
):
    proc = get_processor()
    filters = parse_filters(start_date, end_date, min_passenger, max_passenger, min_fare, max_fare, hours, months)
    filtered_df = proc.get_filtered_df(filters)
    return proc.get_kpis(filtered_df)

@app.get("/charts")
def get_charts(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,
    months: Optional[str] = None
):
    proc = get_processor()
    filters = parse_filters(start_date, end_date, min_passenger, max_passenger, min_fare, max_fare, hours, months)
    filtered_df = proc.get_filtered_df(filters)
    return proc.get_charts_data(filtered_df)

@app.get("/map")
def get_map(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,
    months: Optional[str] = None,
    max_points: int = 8000
):
    proc = get_processor()
    filters = parse_filters(start_date, end_date, min_passenger, max_passenger, min_fare, max_fare, hours, months)
    filtered_df = proc.get_filtered_df(filters)
    return proc.get_map_data(filtered_df, max_points=max_points)

@app.get("/summary")
def get_summary(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,
    months: Optional[str] = None
):
    proc = get_processor()
    filters = parse_filters(start_date, end_date, min_passenger, max_passenger, min_fare, max_fare, hours, months)
    filtered_df = proc.get_filtered_df(filters)
    insights = proc.get_ai_insights(filtered_df)
    return {"insights": insights}

@app.get("/export")
def export_pdf_report(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    min_passenger: Optional[int] = None,
    max_passenger: Optional[int] = None,
    min_fare: Optional[float] = None,
    max_fare: Optional[float] = None,
    hours: Optional[str] = None,
    months: Optional[str] = None
):
    proc = get_processor()
    filters = parse_filters(start_date, end_date, min_passenger, max_passenger, min_fare, max_fare, hours, months)
    filtered_df = proc.get_filtered_df(filters)
    
    kpis = proc.get_kpis(filtered_df)
    insights = proc.get_ai_insights(filtered_df)
    
    # PDF Compilation using ReportLab
    from reportlab.lib.pagesizes import letter
    from reportlab.lib import colors
    from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    
    buffer = io.BytesIO()
    
    # Base layout
    doc = SimpleDocTemplate(
        buffer, 
        pagesize=letter,
        rightMargin=40, leftMargin=40,
        topMargin=40, bottomMargin=40
    )
    
    story = []
    
    # Premium Typography Styles
    styles = getSampleStyleSheet()
    
    # Brand title
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#0B0F19") # Slate Primary
    )
    
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#64748B") # Muted slate
    )
    
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=14,
        leading=18,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=15,
        spaceAfter=10
    )
    
    body_style = ParagraphStyle(
        'BodyText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#334155")
    )
    
    bullet_style = ParagraphStyle(
        'BulletText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        leading=15,
        textColor=colors.HexColor("#1E293B"),
        leftIndent=15,
        firstLineIndent=-10,
        spaceAfter=8
    )

    # Document Header
    story.append(Paragraph("UBER RIDE ANALYTICS", title_style))
    story.append(Paragraph(f"Fleet Executive Insights Report — Generated on {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}", subtitle_style))
    story.append(Spacer(1, 15))
    
    # Render active filters in a clean badge box
    filter_desc = "Applied Filters: "
    filter_items = []
    if start_date: filter_items.append(f"Start Date: {start_date}")
    if end_date: filter_items.append(f"End Date: {end_date}")
    if min_passenger: filter_items.append(f"Min Passengers: {min_passenger}")
    if max_passenger: filter_items.append(f"Max Passengers: {max_passenger}")
    if min_fare: filter_items.append(f"Min Fare: ${min_fare}")
    if max_fare: filter_items.append(f"Max Fare: ${max_fare}")
    if hours: filter_items.append(f"Hours: {hours}")
    if months: filter_items.append(f"Months: {months}")
    
    if not filter_items:
        filter_desc += "None (All historical records)"
    else:
        filter_desc += " | ".join(filter_items)
        
    story.append(Paragraph(f"<b>Query Filters:</b> {filter_desc}", subtitle_style))
    story.append(Spacer(1, 20))
    
    # KPI Grid (styled table)
    story.append(Paragraph("Key Performance Indicators", heading_style))
    
    kpi_data = [
        [
            Paragraph("<b>Total Revenue</b>", body_style), 
            Paragraph(f"${kpis['total_revenue']:,.2f}", body_style),
            Paragraph("<b>Average Fare</b>", body_style),
            Paragraph(f"${kpis['avg_fare']:.2f}", body_style)
        ],
        [
            Paragraph("<b>Total Trips</b>", body_style),
            Paragraph(f"{kpis['total_trips']:,}", body_style),
            Paragraph("<b>Average Passengers</b>", body_style),
            Paragraph(f"{kpis['avg_passengers']:.2f}", body_style)
        ],
        [
            Paragraph("<b>Highest Fare</b>", body_style),
            Paragraph(f"${kpis['highest_fare']:.2f}", body_style),
            Paragraph("<b>Lowest Fare</b>", body_style),
            Paragraph(f"${kpis['lowest_fare']:.2f}", body_style)
        ]
    ]
    
    kpi_table = Table(kpi_data, colWidths=[120, 140, 120, 140])
    kpi_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F8FAFC")), # Light neutral tint
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#E2E8F0")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0, 0), (-1, -1), 10),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 10),
        ('LEFTPADDING', (0, 0), (-1, -1), 12),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    
    story.append(kpi_table)
    story.append(Spacer(1, 25))
    
    # AI Executive Insights
    story.append(Paragraph("Automated Fleet Insights (AI Console)", heading_style))
    for insight in insights:
        # Clean out double asterisks for PDF paragraphs
        clean_insight = insight.replace("**", "<b>", 1).replace("**", "</b>", 1)
        story.append(Paragraph(f"• {clean_insight}", bullet_style))
        
    story.append(Spacer(1, 15))
    
    # Short summary data table
    story.append(Paragraph("Peak Hourly Activity Summary", heading_style))
    # Group and grab top 5 hours
    hour_counts = filtered_df.groupby('hour').agg(
        trips=('fare_amount', 'count'),
        revenue=('fare_amount', 'sum')
    ).reset_index().sort_values(by='trips', ascending=False).head(5)
    
    table_headers = [
        Paragraph("<b>Hour</b>", body_style), 
        Paragraph("<b>Trips</b>", body_style), 
        Paragraph("<b>Total Revenue</b>", body_style),
        Paragraph("<b>Avg Fare</b>", body_style)
    ]
    
    summary_rows = [table_headers]
    for _, row in hour_counts.iterrows():
        avg_f = row['revenue'] / row['trips'] if row['trips'] > 0 else 0
        summary_rows.append([
            Paragraph(f"{int(row['hour']):02d}:00", body_style),
            Paragraph(f"{int(row['trips']):,}", body_style),
            Paragraph(f"${row['revenue']:,.2f}", body_style),
            Paragraph(f"${avg_f:.2f}", body_style)
        ])
        
    summary_table = Table(summary_rows, colWidths=[120, 130, 140, 130])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#E2E8F0")),
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 12),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    
    story.append(summary_table)
    
    # Build Document
    doc.build(story)
    
    buffer.seek(0)
    return StreamingResponse(
        buffer, 
        media_type="application/pdf", 
        headers={"Content-Disposition": "attachment; filename=uber_fleet_analytics_report.pdf"}
    )
