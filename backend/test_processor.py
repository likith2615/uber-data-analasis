import sys
import os
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from data_processor import UberDataProcessor

try:
    processor = UberDataProcessor()
    print("SUCCESS: Data processor initialized!")
    
    # Run test aggregation
    print(f"Total rows in cleaned DF: {len(processor.df)}")
    
    kpis = processor.get_kpis(processor.df)
    print("KPIs:")
    for k, v in kpis.items():
        print(f"  {k}: {v}")
        
    charts = processor.get_charts_data(processor.df)
    print("Chart Keys Available:", list(charts.keys()))
    print("Trips hourly shape:", len(charts.get("hourly_trips", [])))
    print("Weekend vs Weekday shape:", len(charts.get("weekend_vs_weekday", [])))
    
    map_points = processor.get_map_data(processor.df, max_points=10)
    print("Sample Map Points (first 2):", map_points[:2])
    
    insights = processor.get_ai_insights(processor.df)
    print("AI Insights:")
    for ins in insights:
        print(f"  - {ins}")
        
except Exception as e:
    print(f"FAILED to initialize/test data processor: {e}")
    import traceback
    traceback.print_exc()
