import os
import pandas as pd
import numpy as np
from datetime import datetime

class UberDataProcessor:
    def __init__(self, csv_path=None):
        if csv_path is None:
            # Look for uber.csv in parent directories or current directory
            possible_paths = [
                "uber.csv",
                "../uber.csv",
                "../../uber.csv",
                os.path.join(os.path.dirname(os.path.dirname(__file__)), "uber.csv") if "__file__" in locals() or "__file__" in globals() else ""
            ]
            for p in possible_paths:
                if p and os.path.exists(p):
                    csv_path = p
                    break
        
        if not csv_path or not os.path.exists(csv_path):
            raise FileNotFoundError(f"uber.csv not found in searches: {possible_paths}")
            
        print(f"Loading Uber dataset from {csv_path}...")
        self.raw_df = pd.read_csv(csv_path)
        print(f"Loaded {len(self.raw_df)} rows. Cleaning data...")
        self.df = self._clean_data(self.raw_df)
        print(f"Cleaned dataset: {len(self.df)} rows remain.")

    def _clean_data(self, df):
        # Drop rows with missing values
        df = df.dropna(subset=[
            'fare_amount', 'pickup_datetime', 
            'pickup_longitude', 'pickup_latitude', 
            'dropoff_longitude', 'dropoff_latitude', 
            'passenger_count'
        ])
        
        # Filter coordinates to New York City metropolitan area
        # Roughly: Lat [40.5, 40.9], Lon [-74.25, -73.7]
        df = df[
            (df['pickup_latitude'] >= 40.5) & (df['pickup_latitude'] <= 40.9) &
            (df['pickup_longitude'] >= -74.25) & (df['pickup_longitude'] <= -73.7) &
            (df['dropoff_latitude'] >= 40.5) & (df['dropoff_latitude'] <= 40.9) &
            (df['dropoff_longitude'] >= -74.25) & (df['dropoff_longitude'] <= -73.7)
        ]
        
        # Filter fares: positive fares, reasonable upper limit ($500)
        df = df[(df['fare_amount'] > 0) & (df['fare_amount'] <= 500)]
        
        # Filter passenger count: standard car passenger counts (1 to 6)
        df = df[(df['passenger_count'] >= 1) & (df['passenger_count'] <= 6)]
        
        # Convert pickup_datetime to datetime object
        df['pickup_datetime'] = pd.to_datetime(df['pickup_datetime'], errors='coerce')
        df = df.dropna(subset=['pickup_datetime'])
        
        # Extract features
        df['hour'] = df['pickup_datetime'].dt.hour
        df['day_of_week'] = df['pickup_datetime'].dt.dayofweek  # 0=Monday, 6=Sunday
        df['day_name'] = df['pickup_datetime'].dt.day_name()
        df['month'] = df['pickup_datetime'].dt.month
        df['month_name'] = df['pickup_datetime'].dt.month_name()
        df['year'] = df['pickup_datetime'].dt.year
        df['is_weekend'] = df['day_of_week'].isin([5, 6]).astype(int)
        df['date'] = df['pickup_datetime'].dt.date
        df['year_month'] = df['pickup_datetime'].dt.tz_localize(None).dt.to_period('M').astype(str)
        
        return df

    def get_filtered_df(self, filters=None):
        if not filters:
            return self.df
            
        filtered = self.df
        
        # 1. Date Range Filter
        start_date = filters.get('start_date')
        end_date = filters.get('end_date')
        if start_date:
            dt_start = pd.to_datetime(start_date).date()
            filtered = filtered[filtered['date'] >= dt_start]
        if end_date:
            dt_end = pd.to_datetime(end_date).date()
            filtered = filtered[filtered['date'] <= dt_end]
            
        # 2. Passenger Count Filter
        min_passengers = filters.get('min_passengers')
        max_passengers = filters.get('max_passengers')
        if min_passengers is not None:
            filtered = filtered[filtered['passenger_count'] >= int(min_passengers)]
        if max_passengers is not None:
            filtered = filtered[filtered['passenger_count'] <= int(max_passengers)]
            
        # 3. Fare Range Filter
        min_fare = filters.get('min_fare')
        max_fare = filters.get('max_fare')
        if min_fare is not None:
            filtered = filtered[filtered['fare_amount'] >= float(min_fare)]
        if max_fare is not None:
            filtered = filtered[filtered['fare_amount'] <= float(max_fare)]
            
        # 4. Hour Filter
        hours = filters.get('hours')
        if hours is not None:
            # Expecting a list of hours, e.g. [8, 9, 10, 17, 18]
            if isinstance(hours, list) and len(hours) > 0:
                filtered = filtered[filtered['hour'].isin(hours)]
            elif isinstance(hours, int):
                filtered = filtered[filtered['hour'] == hours]
                
        # 5. Month Filter
        months = filters.get('months')
        if months is not None:
            # Expecting a list of months, e.g. [1, 2, 12]
            if isinstance(months, list) and len(months) > 0:
                filtered = filtered[filtered['month'].isin(months)]
            elif isinstance(months, int):
                filtered = filtered[filtered['month'] == months]
                
        return filtered

    def get_kpis(self, df):
        if len(df) == 0:
            return {
                "total_trips": 0,
                "avg_fare": 0.0,
                "total_revenue": 0.0,
                "avg_passengers": 0.0,
                "highest_fare": 0.0,
                "lowest_fare": 0.0
            }
            
        return {
            "total_trips": int(len(df)),
            "avg_fare": float(df['fare_amount'].mean()),
            "total_revenue": float(df['fare_amount'].sum()),
            "avg_passengers": float(df['passenger_count'].mean()),
            "highest_fare": float(df['fare_amount'].max()),
            "lowest_fare": float(df['fare_amount'].min())
        }

    def get_charts_data(self, df):
        if len(df) == 0:
            return {}

        # Order of weekdays
        weekday_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
        month_order = ['January', 'February', 'March', 'April', 'May', 'June', 
                       'July', 'August', 'September', 'October', 'November', 'December']

        # 1. Trips & Revenue per Hour
        hour_agg = df.groupby('hour').agg(
            trips=('fare_amount', 'count'),
            revenue=('fare_amount', 'sum')
        ).reset_index()
        # fill empty hours if any
        all_hours = pd.DataFrame({'hour': range(24)})
        hour_agg = pd.merge(all_hours, hour_agg, on='hour', how='left').fillna(0)
        hour_data = hour_agg.to_dict(orient='records')

        # 2. Trips per Day of Week
        day_agg = df.groupby('day_name').agg(
            trips=('fare_amount', 'count'),
            revenue=('fare_amount', 'sum')
        ).reindex(weekday_order).reset_index()
        day_agg['day_name'] = day_agg['day_name'].fillna('')
        day_agg = day_agg.fillna(0)
        day_data = day_agg.to_dict(orient='records')

        # 3. Trips per Month
        month_agg = df.groupby('month_name').agg(
            trips=('fare_amount', 'count'),
            revenue=('fare_amount', 'sum')
        ).reindex(month_order).reset_index()
        month_agg['month_name'] = month_agg['month_name'].fillna('')
        month_agg = month_agg.fillna(0)
        month_data = month_agg.to_dict(orient='records')

        # 4. Fare Distribution Histogram (Binned)
        # Create bins from 0 to 100 with width 5, then a final 100+ bin
        bins = list(range(0, 51, 5)) + [100, 500]
        labels = [f"${i}-${i+5}" for i in range(0, 45, 5)] + ["$45-$50", "$50-$100", "$100+"]
        df_copy = df.copy()
        df_copy['fare_bin'] = pd.cut(df_copy['fare_amount'], bins=bins, labels=labels, right=False)
        fare_dist = df_copy.groupby('fare_bin', observed=False).size().reset_index(name='count')
        fare_dist_data = fare_dist.to_dict(orient='records')

        # 5. Average Fare by Passenger Count
        pass_fare = df.groupby('passenger_count').agg(
            avg_fare=('fare_amount', 'mean'),
            trips=('fare_amount', 'count')
        ).reset_index()
        pass_fare_data = pass_fare.to_dict(orient='records')

        # 6. Revenue Trend (Daily or Monthly depending on date range size)
        # If range spans > 6 months, group by Month-Year. Otherwise by Day.
        unique_dates = df['date'].nunique()
        if unique_dates > 120:
            trend_df = df.groupby('year_month').agg(
                revenue=('fare_amount', 'sum'),
                trips=('fare_amount', 'count')
            ).sort_index().reset_index()
            trend_df.rename(columns={'year_month': 'label'}, inplace=True)
        else:
            trend_df = df.groupby('date').agg(
                revenue=('fare_amount', 'sum'),
                trips=('fare_amount', 'count')
            ).sort_index().reset_index()
            trend_df['label'] = trend_df['date'].apply(lambda x: x.strftime('%Y-%m-%d'))
            trend_df.drop(columns=['date'], inplace=True)
        trend_data = trend_df.to_dict(orient='records')

        # 7. Passenger Count Distribution (Pie Chart)
        pass_dist = df.groupby('passenger_count').size().reset_index(name='count')
        pass_dist_data = pass_dist.to_dict(orient='records')

        # 8. Monthly Revenue
        monthly_rev = month_agg[['month_name', 'revenue']].to_dict(orient='records')

        # 9. Hourly Revenue
        hourly_rev = hour_agg[['hour', 'revenue']].to_dict(orient='records')

        # 10. Weekend vs Weekday Analysis
        weekend_agg = df.groupby('is_weekend').agg(
            trips=('fare_amount', 'count'),
            avg_fare=('fare_amount', 'mean'),
            revenue=('fare_amount', 'sum')
        ).reset_index()
        # Map 0 -> Weekday, 1 -> Weekend
        weekend_agg['type'] = weekend_agg['is_weekend'].map({0: 'Weekday', 1: 'Weekend'})
        weekend_data = weekend_agg.to_dict(orient='records')

        return {
            "hourly_trips": hour_data,
            "daily_trips": day_data,
            "monthly_trips": month_data,
            "fare_distribution": fare_dist_data,
            "fare_by_passenger": pass_fare_data,
            "revenue_trend": trend_data,
            "passenger_distribution": pass_dist_data,
            "monthly_revenue": monthly_rev,
            "hourly_revenue": hourly_rev,
            "weekend_vs_weekday": weekend_data
        }

    def get_map_data(self, df, max_points=8000):
        if len(df) == 0:
            return []
            
        # Sample points to protect client-side Mapbox/Leaflet rendering performance
        if len(df) > max_points:
            sampled = df.sample(n=max_points, random_state=42)
        else:
            sampled = df

        # We return lists of pickups and dropoffs
        pickups = sampled[['pickup_longitude', 'pickup_latitude', 'fare_amount', 'passenger_count', 'hour']].copy()
        pickups.columns = ['lng', 'lat', 'fare', 'passengers', 'hour']
        pickups['type'] = 'pickup'

        dropoffs = sampled[['dropoff_longitude', 'dropoff_latitude', 'fare_amount', 'passenger_count', 'hour']].copy()
        dropoffs.columns = ['lng', 'lat', 'fare', 'passengers', 'hour']
        dropoffs['type'] = 'dropoff'

        # Combine into GeoJSON style or plain array
        # Plain array is lighter for network payload
        points = pd.concat([pickups, dropoffs], ignore_index=True)
        return points.to_dict(orient='records')

    def get_ai_insights(self, df):
        # Calculate interesting metrics to supply the AI panel
        if len(df) == 0:
            return ["No data available to analyze."]

        kpis = self.get_kpis(df)
        total_trips = kpis['total_trips']
        avg_fare = kpis['avg_fare']
        total_revenue = kpis['total_revenue']

        # 1. Peak hour of travel
        hour_counts = df.groupby('hour').size()
        peak_hour = int(hour_counts.idxmax()) if not hour_counts.empty else 0
        peak_hour_name = f"{peak_hour:02d}:00"

        # 2. Peak day of travel
        day_counts = df.groupby('day_name').size()
        peak_day = day_counts.idxmax() if not day_counts.empty else "N/A"

        # 3. Average passenger counts & correlation
        avg_pass = kpis['avg_passengers']

        # 4. Multi-passenger revenue vs Single-passenger revenue
        single_fare = df[df['passenger_count'] == 1]['fare_amount'].mean()
        multi_fare = df[df['passenger_count'] > 1]['fare_amount'].mean()
        passenger_diff = float(multi_fare - single_fare) if not pd.isna(single_fare) and not pd.isna(multi_fare) else 0

        # 5. Weekend vs Weekday revenue shares
        weekday_rev = df[df['is_weekend'] == 0]['fare_amount'].sum()
        weekend_rev = df[df['is_weekend'] == 1]['fare_amount'].sum()
        total_computed = weekday_rev + weekend_rev
        weekend_share = float(weekend_rev / total_computed * 100) if total_computed > 0 else 0

        # Construct rule-based natural language insights resembling a real model
        insights = [
            f"**Peak Demand Hour**: Maximum trips occur at **{peak_hour_name}**. Shift scheduling drivers around this peak could increase efficiency.",
            f"**Weekly Heat**: **{peak_day}** is the highest volume day in the current selection, making it the most lucrative day for fleet operations.",
            f"**Passenger Economics**: Shared rides (2+ passengers) yield an average fare difference of **+${passenger_diff:.2f}** compared to single passenger trips.",
            f"**Weekend Revenue Contribution**: Weekend operations account for **{weekend_share:.1f}%** of total revenue. Target promotions for Friday and Saturday evenings.",
            f"**SaaS Recommendation**: High-density zones are concentrated heavily near Midtown and Lower Manhattan. Fleet allocation should be prioritized dynamically based on hourly coordinate spikes."
        ]
        return insights
