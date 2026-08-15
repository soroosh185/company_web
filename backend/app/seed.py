"""Database seeder — categories + demo companies/products + demo accounts.

Usage:
    cd backend
    python -m app.seed            # idempotent: safe to re-run
"""
from __future__ import annotations

import asyncio
import logging
import sys

from sqlalchemy import select

from app.core.security import hash_password
from app.database.session import SessionLocal

from app.models.category import Category
from app.models.company import Company
from app.models.product import Product
from app.models.user import User
from app.utils.helpers import slugify

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("seed")

CATEGORIES = [
    ("Artificial Intelligence", "ai", "Intelligent systems and machine-learning products", "sparkles"),
    ("Cloud Infrastructure", "cloud-infrastructure", "Cloud platforms, DevOps and hosting tools", "cloud"),
    ("Consumer Electronics", "consumer-electronics", "Smart devices, wearables and home technologies", "device-mobile"),
    ("Industrial Machinery", "industrial-machinery", "Heavy equipment, automation and manufacturing", "cpu"),
    ("Renewable Energy", "renewable-energy", "Solar, wind and clean-energy solutions", "bolt"),
    ("Medical Technology", "medical-technology", "Healthcare devices and bio-tech products", "activity"),
    ("Automotive", "automotive", "Vehicles, parts and transportation systems", "car"),
    ("Software & SaaS", "software-saas", "Business software, platforms and digital services", "code"),
]

DEMO_COMPANIES = [
    {
        "email": "demo@nexatech.io",
        "password": "Demo1234",
        "full_name": "NexaTech Admin",
        "company": {
            "name": "NexaTech Industries",
            "description": "NexaTech builds intelligent edge-computing platforms that power smart factories, autonomous logistics and predictive maintenance. Trusted by 400+ industrial partners across 30 countries.",
            "website": "https://nexatech.io",
            "email": "sales@nexatech.io",
            "phone": "+1 (415) 555-0132",
            "country": "United States",
            "city": "San Francisco",
            "address": "101 Market Street, Suite 4200",
            "booth_number": "A-104",
            "social_links": {"linkedin": "https://linkedin.com/company/nexatech", "x": "https://x.com/nexatech"},
            "founded_year": 2012,
        },
        "products": [
            {
                "title": "NeuraEdge X1 Inference Server",
                "brand": "NexaTech",
                "model": "NX-1001",
                "category_key": "Artificial Intelligence",
                "description": "A rack-scale AI inference appliance delivering 850 TOPS of dense compute with 4x lower latency than GPU clouds. Built for real-time computer vision at the edge.",
                "specifications": {
                    "Compute": "850 TOPS INT8",
                    "Memory": "128 GB HBM3",
                    "Power": "700 W TDP",
                    "Connectivity": "2x 100GbE QSFP28",
                    "Form Factor": "Rack unit",
                    "Cooling": "Liquid assisted",
                },
            },
            {
                "title": "PulseTrack Predictive Maintenance Suite",
                "brand": "NexaTech",
                "model": "PT-2000",
                "category_key": "Artificial Intelligence",
                "description": "Software suite that fuses vibration, thermal and acoustic sensor data to forecast equipment failures 14 days in advance with 97% accuracy.",
                "specifications": {
                    "Analytics": "14-day failure forecast",
                    "Accuracy": "97.2%",
                    "Sensors per gateway": "50",
                    "Deployment": "On-prem or cloud",
                },
            },
        ],
    },
    {
        "email": "demo@aurorapower.com",
        "password": "Demo1234",
        "full_name": "Aurora Power Admin",
        "company": {
            "name": "Aurora Renewable Energy",
            "description": "Aurora designs next-generation bifacial solar panels and modular grid-scale storage. Our 2.1 GW deployed capacity powers over 600,000 households worldwide.",
            "website": "https://aurorapower.com",
            "email": "hello@aurorapower.com",
            "phone": "+49 30 5550 1122",
            "country": "Germany",
            "city": "Berlin",
            "address": "Energieallee 24, 10115 Berlin",
            "booth_number": "C-221",
            "social_links": {"linkedin": "https://linkedin.com/company/aurorapower", "instagram": "https://instagram.com/aurorapower"},
            "founded_year": 2009,
        },
        "products": [
            {
                "title": "Aurora Helios 580W Bifacial Panel",
                "brand": "Aurora",
                "model": "AH-580",
                "category_key": "Renewable Energy",
                "description": "High-yield bifacial N-type TOPCon panel with 22.8% module efficiency and a 30-year linear warranty. Optimised for northern climates.",
                "specifications": {
                    "Power": "580 Wp",
                    "Efficiency": "22.8%",
                    "Cells": "144 N-type TOPCon",
                    "Warranty": "30-year linear",
                    "Dimensions": "2278 x 1134 x 30 mm",
                    "Weight": "32.2 kg",
                },
            }]
},
    {
        "email": "demo@medilife.de",
        "password": "Demo1234",
        "full_name": "MediLife Admin",
        "company": {
            "name": "MediLife Medical Technologies",
            "description": "MediLife develops non-invasive wearable diagnostics and digital health platforms used by 1,200 hospitals. ISO 13485 certified since 2015.",
            "website": "https://medilife-med.com",
            "email": "info@medilife-med.com",
            "phone": "+44 20 7946 0858",
            "country": "United Kingdom",
            "city": "London",
            "address": "88 Harbledown Road, London SW6 7LL",
            "booth_number": "B-310",
            "social_links": {"linkedin": "https://linkedin.com/company/medilife"},
            "founded_year": 2015,
        },
        "products": [
            {
                "title": "VitalBand Continuous Cardiac Monitor",
                "brand": "MediLife",
                "model": "VB-100",
                "category_key": "Medical Technology",
                "description": "Clinical-grade smart band monitoring ECG, SpO2 and blood-pressure trends with AI arrhythmia detection, cleared under CE Class IIa.",
                "specifications": {
                    "ECG": "Single-lead, 24/7",
                    "Battery": "14 days",
                    "Certification": "CE Class IIa",
                    "Connectivity": "BLE 5.2 / LTE-M",
                    "Water resistance": "IP68",
                },
            },
            {
                "title": "Telenurse Remote Monitoring Platform",
                "brand": "MediLife",
                "model": "TN-Cloud",
                "category_key": "Medical Technology",
                "description": "Cloud platform that triages 50,000+ patient streams in real time and escalates critical events to nurses with live risk scoring.",
                "specifications": {
                    "Patients": "50,000+ concurrent",
                    "Latency": "Sub-250 ms alerts",
                    "HL7/FHIR": "Native support",
                    "Compliance": "GDPR / HIPAA",
                },
            },
        ],
    },
    {
        "email": "demo@citydrive.auto",
        "password": "Demo1234",
        "full_name": "CityDrive Admin",
        "company": {
            "name": "CityDrive Automotive",
            "description": "CityDrive engineers electric mobility for cities: compact EVs, swappable battery stations and fleet telematics used by 12 metro areas across Asia and Europe.",
            "website": "https://citydrive.auto",
            "email": "partners@citydrive.auto",
            "phone": "+81 3 5555 0147",
            "country": "Japan",
            "city": "Tokyo",
            "address": "2-1-1 Yaesu, Chuo City, Tokyo 104-0028",
            "booth_number": "D-118",
            "social_links": {"x": "https://x.com/citydrive", "youtube": "https://youtube.com/@citydrive"},
            "founded_year": 2018,
        },
        "products": [
            {
                "title": "CityDrive One Compact EV",
                "brand": "CityDrive",
                "model": "CD-ONE",
                "category_key": "Automotive",
                "description": "A 2.7-metre ultra-compact EV for dense urban environments with 160 km range, a 30-minute fast charge and a smart swappable battery pack.",
                "specifications": {
                    "Range": "160 km WLTP",
                    "Top speed": "100 km/h",
                    "Battery": "17.3 kWh swappable",
                    "Charge": "30 min to 80%",
                    "Seats": "2",
                    "Length": "2.7 m",
                },
            },
            {
                "title": "SwapHub Battery Station",
                "brand": "CityDrive",
                "model": "SH-400",
                "category_key": "Automotive",
                "description": "Automated battery swap station performing a full exchange in under 90 seconds. One hub serves 400 EVs per day.",
                "specifications": {
                    "Swap time": "90 s",
                    "Capacity": "400 swaps/day",
                    "Batteries stored": "32",
                    "Footprint": "34 m2",
                },
            },
        ],
    },
]
async def seed() -> None:
    async with SessionLocal() as session:
        # ─── Categories ───────────────────────────────────────
        cat_map: dict[str, Category] = {}
        for name, slug, desc, icon in CATEGORIES:
            existing = await session.scalar(
                select(Category).where(Category.slug == slug)
            )
            if existing is None:
                existing = Category(name=name, slug=slug, description=desc, icon=icon)
                session.add(existing)
                await session.flush()
            cat_map[name] = existing
        await session.commit()
        logger.info("Seeded %d categories", len(CATEGORIES))

        # ─── Demo companies ───────────────────────────────────
        for demo in DEMO_COMPANIES:
            user = await session.scalar(
                select(User).where(User.email == demo["email"])
            )
            created_user = user is None
            if user is None:
                user = User(
                    email=demo["email"],
                    hashed_password=hash_password(demo["password"]),
                    full_name=demo["full_name"],
                )
                session.add(user)
                await session.flush()

            company = await session.scalar(
                select(Company).where(Company.name == demo["company"]["name"])
            )
            if company is None:
                company_data = {
                    k: v for k, v in demo["company"].items() if k != "name"
                }
                company = Company(
                    user_id=user.id,
                    name=demo["company"]["name"],
                    slug=slugify(demo["company"]["name"]),
                    **company_data,
                )
                session.add(company)
                await session.flush()

            products_added = 0
            for pdata in demo["products"]:
                existing_product = await session.scalar(
                    select(Product).where(
                        Product.company_id == company.id,
                        Product.title == pdata["title"],
                    )
                )
                if existing_product is not None:
                    continue
                cat = cat_map.get(pdata.get("category_key", "Software & SaaS"))
                product = Product(
                    company_id=company.id,
                    category_id=cat.id if cat else None,
                    slug=slugify(pdata["title"], max_length=180),
                    title=pdata["title"],
                    brand=pdata["brand"],
                    model=pdata["model"],
                    description=pdata["description"],
                    specifications=pdata["specifications"],
                    is_published=True,
                )
                session.add(product)
                await session.flush()
                products_added += 1

            if created_user:
                logger.info("Demo account: %s / %s", demo["email"], demo["password"])
            logger.info("Seeded company %s (+%d products)", company.name, products_added)

        await session.commit()
        logger.info("Seed complete.")


if __name__ == "__main__":
    asyncio.run(seed())