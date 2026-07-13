import os
import json
from neo4j import GraphDatabase

from config import NEO4J_URI, NEO4J_USER, NEO4J_PASSWORD

class LocalKGEngine:
    def __init__(self):
        self.db_path = "backend/kg_store.json"
        self.nodes = {}
        self.edges = []
        self.use_neo4j = False
        self.driver = None
        self.load_graph()
        self.init_neo4j()

    def init_neo4j(self):
        """Try connecting to Neo4j, default to false if offline."""
        try:
            self.driver = GraphDatabase.driver(NEO4J_URI, auth=(NEO4J_USER, NEO4J_PASSWORD))
            # Test connection
            with self.driver.session() as session:
                session.run("RETURN 1")
            self.use_neo4j = True
            print("Successfully connected to Neo4j graph database.")
        except Exception as e:
            print(f"Neo4j connection failed: {e}. Falling back to local JSON Knowledge Graph.")
            self.use_neo4j = False

    def load_graph(self):
        """Load graph nodes and edges from JSON."""
        if os.path.exists(self.db_path):
            try:
                with open(self.db_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                    self.nodes = data.get("nodes", {})
                    self.edges = data.get("edges", [])
            except Exception as e:
                print(f"Error loading local graph: {e}")
                self.nodes = {}
                self.edges = []
        else:
            self.nodes = {}
            self.edges = []

    def save_graph(self):
        """Save graph to JSON."""
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        with open(self.db_path, "w", encoding="utf-8") as f:
            json.dump({"nodes": self.nodes, "edges": self.edges}, f, ensure_ascii=False, indent=2)

    def add_node(self, node_id, label, properties=None):
        """Add node to graph database."""
        properties = properties or {}
        if self.use_neo4j:
            try:
                with self.driver.session() as session:
                    # Escape or sanitize label
                    query = f"MERGE (n:{label} {{id: $id}}) ON CREATE SET n += $props ON MATCH SET n += $props"
                    session.run(query, id=node_id, props=properties)
            except Exception as e:
                print(f"Neo4j add_node error: {e}")

        # Local fallback
        self.nodes[node_id] = {
            "id": node_id,
            "label": label,
            "properties": properties
        }
        self.save_graph()

    def add_edge(self, source_id, target_id, rel_type, properties=None):
        """Add directed edge between source and target."""
        properties = properties or {}
        if self.use_neo4j:
            try:
                with self.driver.session() as session:
                    # Match source and target, merge relationship
                    query = (
                        "MATCH (a {id: $source_id}), (b {id: $target_id}) "
                        f"MERGE (a)-[r:{rel_type}]->(b) "
                        "SET r += $props"
                    )
                    session.run(query, source_id=source_id, target_id=target_id, props=properties)
            except Exception as e:
                print(f"Neo4j add_edge error: {e}")

        # Local fallback - prevent duplicates
        exists = any(
            e["source"] == source_id and e["target"] == target_id and e["type"] == rel_type
            for e in self.edges
        )
        if not exists:
            self.edges.append({
                "source": source_id,
                "target": target_id,
                "type": rel_type,
                "properties": properties
            })
            self.save_graph()

    def get_graph(self):
        """Retrieve all nodes and edges for rendering."""
        if self.use_neo4j:
            try:
                with self.driver.session() as session:
                    result = session.run("MATCH (n)-[r]->(m) RETURN n, r, m LIMIT 200")
                    nodes = {}
                    edges = []
                    for record in result:
                        n = record["n"]
                        m = record["m"]
                        r = record["r"]
                        
                        n_id = n.get("id")
                        n_label = list(n.labels)[0] if n.labels else "Asset"
                        n_props = dict(n)
                        
                        m_id = m.get("id")
                        m_label = list(m.labels)[0] if m.labels else "Asset"
                        m_props = dict(m)
                        
                        nodes[n_id] = {"id": n_id, "label": n_label, "properties": n_props}
                        nodes[m_id] = {"id": m_id, "label": m_label, "properties": m_props}
                        
                        edges.append({
                            "source": n_id,
                            "target": m_id,
                            "type": r.type,
                            "properties": dict(r)
                        })
                    
                    # Fetch standalone nodes
                    standalone = session.run("MATCH (n) WHERE NOT (n)-[]-() RETURN n LIMIT 100")
                    for record in standalone:
                        n = record["n"]
                        n_id = n.get("id")
                        n_label = list(n.labels)[0] if n.labels else "Asset"
                        n_props = dict(n)
                        nodes[n_id] = {"id": n_id, "label": n_label, "properties": n_props}
                        
                    return {"nodes": list(nodes.values()), "edges": edges}
            except Exception as e:
                print(f"Neo4j get_graph error: {e}. Defaulting to local graph.")

        # Local fallback
        nodes_list = list(self.nodes.values())
        return {"nodes": nodes_list, "edges": self.edges}

    def close(self):
        if self.driver:
            self.driver.close()

kg_engine = LocalKGEngine()
