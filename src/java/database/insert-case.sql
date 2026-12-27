INSERT INTO cases (id, sort_order, content_json)
VALUES (?, ?, ?)
ON DUPLICATE KEY UPDATE id = id
