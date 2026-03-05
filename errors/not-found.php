<?php
header("Content-Type: application/json");
http_response_code(404);

echo json_encode([
  "status" => "error",
  "message" => "Endpoint tidak ditemukan"
]);
