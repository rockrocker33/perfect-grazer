import json
import os

path = 'src/game/data/star-map-config.json'

if not os.path.exists(path):
    print(f"Error: {path} not found")
    exit(1)

with open(path, 'r', encoding='utf-8') as f:
    data = json.load(f)

nodes = data['nodes']

# 1. Shift Overlay (Y >= 0) down by 100
for node in nodes:
    if node.get('y', 0) >= 0:
        node['y'] += 100

# 2. Add Data Extractor
# Check if already exists to avoid dupes
if not any(n['id'] == 'data_extractor' for n in nodes):
    new_node = {
        "id": "data_extractor",
        "type": "start",
        "x": 0,
        "y": 0,
        "label": "Data Extractor",
        "description": "Unlock Blue Data Collection",
        "cost": 0,
        "currencyType": "blue",
        "unlocked": False,
        "level": 0,
        "maxLevel": 1
    }
    nodes.insert(0, new_node) # Insert at start

# 3. Modify Grazer
grazer = next((n for n in nodes if n['id'] == 'Grazer'), None)
if grazer:
    grazer['type'] = 'passive_mechanic' # Was start
    grazer['prerequisites'] = [{'nodeId': 'data_extractor', 'reqLevel': 1}]
    grazer['unlocked'] = False # Lock it, must buy Data Extractor first

# 4. Modify Heat Unlock
heat = next((n for n in nodes if n['id'] == 'heat_unlock'), None)
if heat:
    heat['prerequisites'] = [{'nodeId': 'data_extractor', 'reqLevel': 1}]
    heat['unlocked'] = False

# Write back
with open(path, 'w', encoding='utf-8') as f:
    json.dump(data, f, indent=2)

print('Updated star-map-config.json')
