<?php
header("Content-Type: application/json");

require_once "../config/Database.php";
require_once "../models/Category.php";

$db = (new Database())->connect();
if (!$db) {
  http_response_code(500);
  echo json_encode([
    "status" => "error",
    "message" => "Koneksi database gagal"
  ]);
  exit;
}

$category = new Category($db);

$method = $_SERVER['REQUEST_METHOD'];
$rawInput = file_get_contents("php://input");
$jsonInput = json_decode($rawInput, true);
$input = is_array($jsonInput) ? $jsonInput : [];

switch ($method) {

  case 'GET':
    if (isset($_GET['id'])) {
      $data = $category->getById($_GET['id']);

      if (!$data) {
        http_response_code(404);
        echo json_encode([
          "status" => "error",
          "message" => "Kategori tidak ditemukan"
        ]);
        exit;
      }
    } else {
      $data = $category->getAll();
    }

    echo json_encode([
      "status" => "success",
      "data" => $data
    ]);
    break;

  case 'POST':
    if (empty($input['nama_kategori'])) {
      http_response_code(400);
      echo json_encode(["status" => "error", "message" => "Nama kategori wajib diisi"]);
      exit;
    }

    if (!$category->create(trim($input['nama_kategori']))) {
      http_response_code(400);
      echo json_encode(["status" => "error", "message" => "Gagal menambahkan kategori"]);
      exit;
    }

    echo json_encode([
      "status" => "success",
      "message" => "Kategori berhasil ditambahkan"
    ]);
    break;

  case 'PUT':
    $id = $_GET['id'] ?? ($input['id'] ?? null);

    if (empty($id)) {
      http_response_code(400);
      echo json_encode([
        "status" => "error",
        "message" => "ID wajib diisi (query ?id=... atau body JSON)"
      ]);
      exit;
    }

    if (empty($input['nama_kategori'])) {
      http_response_code(400);
      echo json_encode(["status" => "error", "message" => "Nama kategori wajib diisi"]);
      exit;
    }

    if (!$category->update($id, trim($input['nama_kategori']))) {
      http_response_code(404);
      echo json_encode([
        "status" => "error",
        "message" => "Kategori tidak ditemukan atau tidak ada perubahan"
      ]);
      exit;
    }

    echo json_encode([
      "status" => "success",
      "message" => "Kategori berhasil diupdate"
    ]);
    break;

  case 'DELETE':
    $id = $_GET['id'] ?? ($input['id'] ?? null);

    if (empty($id)) {
      http_response_code(400);
      echo json_encode([
        "status" => "error",
        "message" => "ID wajib diisi (query ?id=... atau body JSON)"
      ]);
      exit;
    }

    if (!$category->delete($id)) {
      http_response_code(404);
      echo json_encode([
        "status" => "error",
        "message" => "Kategori tidak ditemukan atau sudah terhapus"
      ]);
      exit;
    }

    echo json_encode([
      "status" => "success",
      "message" => "Kategori berhasil dihapus"
    ]);
    break;

  default:
    http_response_code(405);
    echo json_encode([
      "status" => "error",
      "message" => "Method tidak diizinkan"
    ]);
    break;
}
