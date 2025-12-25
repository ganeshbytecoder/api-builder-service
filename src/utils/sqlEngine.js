export const executeSql = (query, dbData) => {
  if (!query || typeof query !== 'string') return { error: 'Invalid query' };
  
  const q = query.trim();
  const lowerQ = q.toLowerCase();

  // Basic SQL Parser using Regex

  // SELECT * FROM table WHERE ...
  if (lowerQ.startsWith('select')) {
    const match = q.match(/SELECT\s+(.+)\s+FROM\s+(\w+)(?:|\s+WHERE\s+(.+))/i);
    if (!match) return { error: 'Invalid SELECT syntax. Try: SELECT * FROM table WHERE id=1' };
    
    const [_, fieldsStr, tableName, whereClause] = match;
    const collection = dbData[tableName];
    
    if (!collection) return { error: `Table '${tableName}' not found` };
    
    let results = [...collection];
    
    if (whereClause) {
        results = filterData(results, whereClause);
    }
    
    // Project fields
    if (fieldsStr.trim() !== '*') {
        const fields = fieldsStr.split(',').map(f => f.trim());
        results = results.map(row => {
            const newRow = {};
            fields.forEach(f => newRow[f] = row[f]);
            return newRow;
        });
    }
    
    return results;
  }

  // INSERT INTO table (col1, col2) VALUES (val1, val2)
  if (lowerQ.startsWith('insert')) {
      // Simplistic parser: INSERT INTO table JSON_OBJECT
      // Supporting standard SQL INSERT is hard with regex, let's support a slightly modified or very simple version
      // Regex for: INSERT INTO table (a,b) VALUES (1,2)
      // For now, let's support: INSERT INTO table {"a":1, "b":2}  <-- easier for hybrid
      // OR standard:
      
      // Try JSON format first as it's easier for our "Mock" engine
      const jsonMatch = q.match(/INSERT\s+INTO\s+(\w+)\s+(.+)/i);
      if (jsonMatch) {
          const [_, tableName, dataStr] = jsonMatch;
          let data;
          try {
              data = JSON.parse(dataStr);
          } catch (e) {
               // Try parsing SQL VALUES style? Too complex for regex for now.
               return { error: 'For Mock Engine, use JSON syntax: INSERT INTO table {"name":"val"}' };
          }
          
          if (!dbData[tableName]) dbData[tableName] = [];
          
          const newDoc = { _id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
          dbData[tableName].push(newDoc);
          return { message: 'Inserted 1 row', row: newDoc };
      }
  }
  
  // UPDATE table SET a=1 WHERE b=2
  if (lowerQ.startsWith('update')) {
      const match = q.match(/UPDATE\s+(\w+)\s+SET\s+(.+?)\s+WHERE\s+(.+)/i);
      if (!match) return { error: 'Invalid UPDATE syntax. Try: UPDATE table SET name="new" WHERE id=1' };
      
      const [_, tableName, setClause, whereClause] = match;
      if (!dbData[tableName]) return { error: `Table '${tableName}' not found` };
      
      // Parse SET: col1=val1, col2=val2 (Very basic)
      const updates = {};
      setClause.split(',').forEach(pair => {
          const [key, val] = pair.split('=').map(x => x.trim());
          // Remove quotes if present
          const cleanVal = val.replace(/^['"]|['"]$/g, '');
          updates[key] = cleanVal;
      });
      
      let count = 0;
      dbData[tableName] = dbData[tableName].map(row => {
          if (evaluateWhere(row, whereClause)) {
              count++;
              return { ...row, ...updates, updatedAt: new Date().toISOString() };
          }
          return row;
      });
      
      return { message: `Updated ${count} rows` };
  }

  // DELETE FROM table WHERE ...
  if (lowerQ.startsWith('delete')) {
      const match = q.match(/DELETE\s+FROM\s+(\w+)\s+WHERE\s+(.+)/i);
      if (!match) return { error: 'Invalid DELETE syntax. Try: DELETE FROM table WHERE id=1' };
      
      const [_, tableName, whereClause] = match;
      if (!dbData[tableName]) return { error: `Table '${tableName}' not found` };
      
      const initialLen = dbData[tableName].length;
      dbData[tableName] = dbData[tableName].filter(row => !evaluateWhere(row, whereClause));
      
      return { message: `Deleted ${initialLen - dbData[tableName].length} rows` };
  }

  return { error: 'Unknown Command' };
};

// Helper for simple WHERE clause: id=1 AND name='bob'
function filterData(data, whereClause) {
    return data.filter(row => evaluateWhere(row, whereClause));
}

function evaluateWhere(row, whereClause) {
    // Very Basic: Split by AND (OR not supported yet)
    const conditions = whereClause.split(/\s+AND\s+/i);
    return conditions.every(cond => {
        // Support =, !=, >, <
        // name='bob'
        let match = cond.match(/(\w+)\s*=\s*(.+)/);
        if (match) {
            const [_, key, val] = match;
            const cleanVal = val.trim().replace(/^['"]|['"]$/g, '');
            // Simple type check
            return String(row[key]) == cleanVal;
        }
        
        match = cond.match(/(\w+)\s*!=\s*(.+)/);
        if (match) {
             const [_, key, val] = match;
             const cleanVal = val.trim().replace(/^['"]|['"]$/g, '');
             return String(row[key]) != cleanVal;
        }
        
        return false; 
    });
}
