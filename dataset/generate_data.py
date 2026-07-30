"""
Synthetic Dataset Generator for AI Fleet Intelligence Platform.
Generates realistic equipment rental data including:
- 500+ Equipment
- 100 Sites
- 300 Operators
- 10,000+ Usage Logs
- 2 Years of Rental History
"""

import sys
import os
import random
from datetime import datetime, timedelta, timezone
from faker import Faker

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.core.database import engine, SessionLocal, Base
from app.core.security import get_password_hash
from app.models.user import User
from app.models.equipment import Equipment
from app.models.site import Site
from app.models.operator import Operator
from app.models.rental import Rental
from app.models.usage_log import UsageLog
from app.models.alert import Alert
from app.models.maintenance import MaintenanceRecord
from app.models.recommendation import Recommendation

fake = Faker()
random.seed(42)
Faker.seed(42)

EQUIPMENT_TYPES = ["Excavator", "Crane", "Bulldozer", "Grader", "Loader", "Dump Truck", "Compactor", "Drill Rig"]
MANUFACTURERS = ["Caterpillar", "Komatsu", "Volvo", "JCB", "Hitachi", "Liebherr", "Deere", "Case"]
SITE_TYPES = ["construction", "mining", "storage_yard"]
SPECIALIZATIONS = ["Excavator", "Crane", "Bulldozer", "Multi", "Heavy Equipment", "Loader"]
STATES = ["California", "Texas", "Florida", "New York", "Ohio", "Illinois", "Georgia", "Arizona", "Nevada", "Washington"]
CITIES = {
    "California": ["Los Angeles", "San Francisco", "San Diego"],
    "Texas": ["Houston", "Dallas", "Austin"],
    "Florida": ["Miami", "Tampa", "Orlando"],
    "New York": ["New York", "Buffalo", "Albany"],
    "Ohio": ["Columbus", "Cleveland", "Cincinnati"],
    "Illinois": ["Chicago", "Springfield"],
    "Georgia": ["Atlanta", "Savannah"],
    "Arizona": ["Phoenix", "Tucson"],
    "Nevada": ["Las Vegas", "Reno"],
    "Washington": ["Seattle", "Tacoma"],
}

ALERT_TEMPLATES = [
    {"type": "overdue", "severity": "critical", "title_tmpl": "{eq} is overdue by {days} days", "rec": "Return immediately to avoid penalties"},
    {"type": "due_soon", "severity": "high", "title_tmpl": "{eq} return due in {days} days", "rec": "Prepare for equipment return"},
    {"type": "idle", "severity": "high", "title_tmpl": "{eq} has been idle for {hours}h", "rec": "Consider reallocation or shutdown"},
    {"type": "low_utilization", "severity": "medium", "title_tmpl": "{eq} utilization at {pct}%", "rec": "Reallocate to higher-demand site"},
    {"type": "high_fuel", "severity": "medium", "title_tmpl": "{eq} fuel consumption {pct}% above baseline", "rec": "Inspect engine and fuel system"},
    {"type": "maintenance_due", "severity": "high", "title_tmpl": "{eq} maintenance due in {hours}h", "rec": "Schedule preventive maintenance"},
    {"type": "no_operator", "severity": "medium", "title_tmpl": "{eq} has no assigned operator", "rec": "Assign available operator"},
    {"type": "anomaly", "severity": "high", "title_tmpl": "{eq} usage anomaly detected", "rec": "Investigate unusual activity"},
]


def create_tables():
    print("Creating database tables...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    print("Tables created.")


def generate_users(db):
    print("Generating users...")
    users = [
        User(email="admin@fleet.ai", username="admin", hashed_password=get_password_hash("admin123"),
             full_name="System Administrator", role="admin"),
        User(email="fleet@fleet.ai", username="fleet_manager", hashed_password=get_password_hash("fleet123"),
             full_name="James Wilson", role="fleet_manager"),
        User(email="site@fleet.ai", username="site_manager", hashed_password=get_password_hash("site123"),
             full_name="Sarah Chen", role="site_manager"),
        User(email="operator@fleet.ai", username="operator", hashed_password=get_password_hash("op123"),
             full_name="Mike Johnson", role="operator"),
    ]
    db.add_all(users)
    db.commit()
    print(f"  Created {len(users)} users")
    return users


def generate_sites(db, count=100):
    print(f"Generating {count} sites...")
    sites = []
    for i in range(1, count + 1):
        state = random.choice(STATES)
        city = random.choice(CITIES[state])
        site_type = random.choice(SITE_TYPES)
        sites.append(Site(
            site_id=f"S{i:03d}",
            name=f"{city} {site_type.replace('_', ' ').title()} Site {i}",
            site_type=site_type,
            location=fake.street_address(),
            city=city,
            state=state,
            gps_latitude=round(random.uniform(25.0, 48.0), 6),
            gps_longitude=round(random.uniform(-124.0, -71.0), 6),
            manager_name=fake.name(),
            contact_phone=fake.numerify("###-###-####"),
            capacity=random.randint(10, 100),
        ))
    db.add_all(sites)
    db.commit()
    print(f"  Created {len(sites)} sites")
    return sites


def generate_operators(db, count=300):
    print(f"Generating {count} operators...")
    operators = []
    for i in range(1, count + 1):
        operators.append(Operator(
            operator_id=f"OP{i:03d}",
            full_name=fake.name(),
            email=fake.unique.email(),
            phone=fake.phone_number(),
            license_number=f"LIC-{fake.bothify('???-####').upper()}",
            specialization=random.choice(SPECIALIZATIONS),
            experience_years=random.randint(1, 25),
            rating=round(random.uniform(3.0, 5.0), 1),
            productivity_score=round(random.uniform(40, 98), 1),
            total_hours_operated=round(random.uniform(100, 15000), 1),
            is_available=random.random() > 0.3,
        ))
    db.add_all(operators)
    db.commit()
    print(f"  Created {len(operators)} operators")
    return operators


def generate_equipment(db, sites, operators, count=500):
    print(f"Generating {count} equipment...")
    equipment_list = []
    statuses = ["available"] * 40 + ["rented"] * 35 + ["maintenance"] * 10 + ["overdue"] * 10 + ["retired"] * 5

    for i in range(1, count + 1):
        eq_type = random.choice(EQUIPMENT_TYPES)
        mfr = random.choice(MANUFACTURERS)
        status = random.choice(statuses)
        site = random.choice(sites) if status != "retired" else None
        operator = random.choice(operators) if status == "rented" else None

        daily_rates = {
            "Excavator": random.uniform(800, 2000),
            "Crane": random.uniform(1200, 3500),
            "Bulldozer": random.uniform(700, 1800),
            "Grader": random.uniform(600, 1500),
            "Loader": random.uniform(500, 1200),
            "Dump Truck": random.uniform(400, 1000),
            "Compactor": random.uniform(300, 800),
            "Drill Rig": random.uniform(1500, 4000),
        }

        engine_hours = round(random.uniform(100, 12000), 1)
        maint_interval = random.choice([250, 500, 750, 1000])

        equipment_list.append(Equipment(
            equipment_id=f"EQX{i:04d}",
            equipment_type=eq_type,
            serial_number=f"{mfr[:3].upper()}-{fake.bothify('####-??##').upper()}",
            manufacturer=mfr,
            model=f"{mfr} {eq_type} {random.choice(['X1', 'X2', 'Pro', 'Max', 'Elite', 'HD'])}",
            year=random.randint(2015, 2025),
            status=status,
            condition=random.choice(["excellent", "good", "good", "fair", "poor"]),
            current_site_id=site.id if site else None,
            current_operator_id=operator.id if operator else None,
            engine_hours=engine_hours,
            fuel_capacity=random.uniform(200, 800),
            current_fuel_level=random.uniform(20, 100),
            daily_rental_cost=round(daily_rates.get(eq_type, 500), 2),
            hourly_rental_cost=round(daily_rates.get(eq_type, 500) / 8, 2),
            maintenance_interval_hours=maint_interval,
            last_maintenance_date=fake.date_time_between(start_date="-6M", end_date="now", tzinfo=timezone.utc),
            gps_latitude=round(random.uniform(25.0, 48.0), 6),
            gps_longitude=round(random.uniform(-124.0, -71.0), 6),
        ))
    db.add_all(equipment_list)
    db.commit()
    print(f"  Created {len(equipment_list)} equipment")
    return equipment_list


def generate_rentals(db, equipment_list, sites, operators, count=2000):
    print(f"Generating {count} rental records (2 years)...")
    rentals = []
    start_date = datetime.now(timezone.utc) - timedelta(days=730)

    for i in range(1, count + 1):
        eq = random.choice(equipment_list)
        site = random.choice(sites)
        op = random.choice(operators)

        check_in = fake.date_time_between(start_date=start_date, end_date="now", tzinfo=timezone.utc)
        rental_days = random.randint(5, 90)
        expected_return = check_in + timedelta(days=rental_days)

        is_returned = expected_return < datetime.now(timezone.utc) and random.random() > 0.15
        is_overdue = not is_returned and expected_return < datetime.now(timezone.utc)

        actual_return = None
        late_fee = 0
        status = "active"

        if is_returned:
            late_days = random.randint(-2, 5) if random.random() > 0.7 else 0
            actual_return = expected_return + timedelta(days=late_days)
            if late_days > 0:
                late_fee = late_days * eq.daily_rental_cost * 1.5
            status = "returned"
        elif is_overdue:
            status = "overdue"
        elif random.random() > 0.85:
            status = "extended"

        total_cost = rental_days * eq.daily_rental_cost + late_fee
        eh_start = round(random.uniform(100, 8000), 1)

        rentals.append(Rental(
            rental_id=f"RNT-{fake.bothify('????????').upper()}",
            equipment_id=eq.id,
            site_id=site.id,
            operator_id=op.id,
            check_in_date=check_in,
            expected_return_date=expected_return,
            actual_return_date=actual_return,
            status=status,
            rental_days=rental_days,
            daily_rate=eq.daily_rental_cost,
            total_cost=round(total_cost, 2),
            extension_count=random.randint(0, 3) if status == "extended" else 0,
            late_fee=round(late_fee, 2),
            engine_hours_start=eh_start,
            engine_hours_end=round(eh_start + random.uniform(50, 500), 1) if is_returned else None,
            fuel_level_start=round(random.uniform(50, 100), 1),
            fuel_level_end=round(random.uniform(10, 80), 1) if is_returned else None,
        ))

    db.add_all(rentals)
    db.commit()
    print(f"  Created {len(rentals)} rentals")
    return rentals


def generate_usage_logs(db, equipment_list, operators, sites, count=12000):
    print(f"Generating {count} usage logs...")
    logs = []
    start_date = datetime.now(timezone.utc) - timedelta(days=365)

    for i in range(count):
        eq = random.choice(equipment_list)
        op = random.choice(operators)
        site = random.choice(sites)

        log_date = fake.date_time_between(start_date=start_date, end_date="now", tzinfo=timezone.utc)
        runtime = round(random.uniform(0.5, 14), 1)
        idle = round(random.uniform(0, 10), 1)
        total = runtime + idle
        utilization = round((runtime / total * 100) if total > 0 else 0, 1)

        fuel = round(runtime * random.uniform(3, 8), 1)
        fuel_eff = round(fuel / runtime, 2) if runtime > 0 else 0

        logs.append(UsageLog(
            equipment_id=eq.id,
            operator_id=op.id,
            site_id=site.id,
            log_date=log_date,
            start_time=log_date,
            end_time=log_date + timedelta(hours=total),
            runtime_hours=runtime,
            engine_hours=round(eq.engine_hours + runtime, 1),
            operating_hours=runtime,
            idle_hours=idle,
            fuel_consumed=fuel,
            fuel_efficiency=fuel_eff,
            fuel_level_start=round(random.uniform(40, 100), 1),
            fuel_level_end=round(random.uniform(10, 80), 1),
            distance_traveled=round(random.uniform(0, 50), 1),
            operating_cycles=random.randint(10, 200),
            load_intensity=round(random.uniform(20, 95), 1),
            gps_latitude=round(random.uniform(25.0, 48.0), 6),
            gps_longitude=round(random.uniform(-124.0, -71.0), 6),
            downtime_hours=round(random.uniform(0, 3), 1),
            maintenance_downtime=round(random.uniform(0, 1), 1) if random.random() > 0.8 else 0,
            utilization_percent=utilization,
            productivity_score=round(min(utilization * random.uniform(0.9, 1.2), 100), 1),
        ))

    db.add_all(logs)
    db.commit()
    print(f"  Created {len(logs)} usage logs")
    return logs


def generate_alerts(db, equipment_list):
    print("Generating alerts...")
    alerts = []

    for eq in random.sample(equipment_list, min(150, len(equipment_list))):
        template = random.choice(ALERT_TEMPLATES)
        days_val = random.randint(1, 10)
        hours_val = round(random.uniform(4, 16), 1)
        pct_val = random.randint(15, 45)

        title = template["title_tmpl"].format(eq=eq.equipment_id, days=days_val, hours=hours_val, pct=pct_val)

        alerts.append(Alert(
            equipment_id=eq.id,
            alert_type=template["type"],
            severity=template["severity"],
            title=title,
            message=f"{title}. {eq.equipment_type} at site requires attention.",
            recommendation=template["rec"],
            is_read=random.random() > 0.6,
            is_resolved=random.random() > 0.7,
            escalation_level=random.randint(0, 3),
            confidence_score=round(random.uniform(60, 99), 1),
            created_at=fake.date_time_between(start_date="-30d", end_date="now", tzinfo=timezone.utc),
        ))

    db.add_all(alerts)
    db.commit()
    print(f"  Created {len(alerts)} alerts")
    return alerts


def generate_maintenance_records(db, equipment_list):
    print("Generating maintenance records...")
    records = []
    maint_types = ["preventive", "corrective", "emergency"]
    parts = ["Oil Filter", "Air Filter", "Hydraulic Pump", "Engine Belt", "Brake Pads",
             "Tracks", "Bucket Teeth", "Fuel Injector", "Alternator", "Starter Motor"]

    for eq in equipment_list:
        num_records = random.randint(1, 6)
        for _ in range(num_records):
            service_date = fake.date_time_between(start_date="-2y", end_date="now", tzinfo=timezone.utc)
            records.append(MaintenanceRecord(
                equipment_id=eq.id,
                maintenance_type=random.choice(maint_types),
                description=f"Scheduled {random.choice(maint_types)} maintenance",
                parts_replaced=", ".join(random.sample(parts, random.randint(1, 3))),
                cost=round(random.uniform(200, 8000), 2),
                downtime_hours=round(random.uniform(2, 48), 1),
                engine_hours_at_service=round(random.uniform(100, eq.engine_hours), 1),
                next_service_engine_hours=round(eq.engine_hours + random.uniform(200, 1000), 1),
                service_date=service_date,
                completed_date=service_date + timedelta(hours=random.randint(2, 72)),
                status="completed",
                technician=fake.name(),
            ))

    db.add_all(records)
    db.commit()
    print(f"  Created {len(records)} maintenance records")
    return records


def generate_recommendations(db, equipment_list, sites):
    print("Generating AI recommendations...")
    recs = []
    categories = [
        ("return", "critical", "Return overdue equipment", "Equipment is overdue, accumulating penalties"),
        ("relocate", "high", "Relocate to high-demand site", "Demand increasing at target site"),
        ("inspect", "medium", "Inspect equipment", "Fuel consumption anomaly detected"),
        ("maintain", "high", "Schedule maintenance", "Approaching maintenance threshold"),
        ("reduce_idle", "medium", "Reduce idle time", "Equipment underutilized"),
        ("assign_operator", "medium", "Assign operator", "No operator assigned to active equipment"),
    ]

    for eq in random.sample(equipment_list, min(50, len(equipment_list))):
        cat, priority, title_base, reason_base = random.choice(categories)
        target_site = random.choice(sites)

        recs.append(Recommendation(
            equipment_id=eq.id,
            category=cat,
            priority=priority,
            title=f"{title_base}: {eq.equipment_id}",
            description=f"{eq.equipment_type} {eq.equipment_id} requires action",
            reason=f"{reason_base}. Confidence: {random.randint(70, 98)}%",
            action=f"Move {eq.equipment_id} to {target_site.name}" if cat == "relocate" else f"Take action on {eq.equipment_id}",
            confidence_score=round(random.uniform(65, 99), 1),
            estimated_savings=round(random.uniform(500, 10000), 2) if cat in ("reduce_idle", "relocate") else None,
            estimated_penalty=round(random.uniform(200, 5000), 2) if cat == "return" else None,
            created_at=fake.date_time_between(start_date="-7d", end_date="now", tzinfo=timezone.utc),
        ))

    db.add_all(recs)
    db.commit()
    print(f"  Created {len(recs)} recommendations")
    return recs


def main():
    print("=" * 60)
    print("AI Fleet Intelligence Platform - Dataset Generator")
    print("=" * 60)

    create_tables()

    db = SessionLocal()
    try:
        users = generate_users(db)
        sites = generate_sites(db, 100)
        operators = generate_operators(db, 300)
        equipment = generate_equipment(db, sites, operators, 500)
        rentals = generate_rentals(db, equipment, sites, operators, 2000)
        usage_logs = generate_usage_logs(db, equipment, operators, sites, 12000)
        alerts = generate_alerts(db, equipment)
        maintenance = generate_maintenance_records(db, equipment)
        recommendations = generate_recommendations(db, equipment, sites)

        print("\n" + "=" * 60)
        print("Dataset generation complete!")
        print("=" * 60)
        print(f"  Users:              {len(users)}")
        print(f"  Sites:              {len(sites)}")
        print(f"  Operators:          {len(operators)}")
        print(f"  Equipment:          {len(equipment)}")
        print(f"  Rentals:            {len(rentals)}")
        print(f"  Usage Logs:         {len(usage_logs)}")
        print(f"  Alerts:             {len(alerts)}")
        print(f"  Maintenance:        {len(maintenance)}")
        print(f"  Recommendations:    {len(recommendations)}")
        print("=" * 60)
        print("\nLogin credentials:")
        print("  Admin:         admin / admin123")
        print("  Fleet Manager: fleet_manager / fleet123")
        print("  Site Manager:  site_manager / site123")
        print("  Operator:      operator / op123")

    finally:
        db.close()


if __name__ == "__main__":
    main()
