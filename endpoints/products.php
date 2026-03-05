<?php
header("Content-Type: application/json");

require_once "../config/Database.php";
require_once "../models/Product.php";

$db = (new Database())->connect();
if (!$db) {
  http_response_code(500);
  echo json_encode([
    "status" => "error",
    "message" => "Koneksi database gagal"
  ]);
  exit;
}

$product = new Product($db);

$method = $_SERVER['REQUEST_METHOD'];
$rawInput = file_get_contents("php://input");
$jsonInput = json_decode($rawInput, true);
$input = is_array($jsonInput) ? $jsonInput : [];

switch ($method) {

  case 'GET':

    if (isset($_GET['id'])) {
      $data = $product->getById($_GET['id']);

      if (!$data) {
        http_response_code(404);
        echo json_encode([
          "status" => "error",
          "message" => "Produk tidak ditemukan"
        ]);
        exit;
      }
    } elseif (isset($_GET['category'])) {
      $data = $product->getByCategory($_GET['category']);
    } else {
      $data = $product->getAll();
    }

    echo json_encode([
      "status" => "success",
      "data" => $data
    ]);
    break;

  case 'POST':
    if (
      empty($input['nama_barang']) ||
      !isset($input['harga']) ||
      !isset($input['stok']) ||
      empty($input['category_id'])
    ) {
      http_response_code(400);
      echo json_encode([
        "status" => "error",
        "message" => "Field wajib: nama_barang, harga, stok, category_id"
      ]);
      exit;
    }

    if (!$product->create(
      $input['nama_barang'],
      $input['harga'],
      $input['stok'],
      $input['category_id']
    )) {
      http_response_code(400);
      echo json_encode(["status" => "error", "message" => "Gagal menambahkan data"]);
      exit;
    }

    echo json_encode([
      "status" => "success",
      "message" => "Produk berhasil ditambahkan"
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

    if (
      empty($input['nama_barang']) ||
      !isset($input['harga']) ||
      !isset($input['stok']) ||
      empty($input['category_id'])
    ) {
      http_response_code(400);
      echo json_encode([
        "status" => "error",
        "message" => "Field wajib: nama_barang, harga, stok, category_id"
      ]);
      exit;
    }

    if (!$product->update(
      $id,
      $input['nama_barang'],
      $input['harga'],
      $input['stok'],
      $input['category_id']
    )) {
      http_response_code(404);
      echo json_encode([
        "status" => "error",
        "message" => "Produk tidak ditemukan atau tidak ada perubahan"
      ]);
      exit;
    }

    echo json_encode([
      "status" => "success",
      "message" => "Produk berhasil diupdate"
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

    if (!$product->delete($id)) {
      http_response_code(404);
      echo json_encode([
        "status" => "error",
        "message" => "Produk tidak ditemukan atau sudah terhapus"
      ]);
      exit;
    }
    echo json_encode([
      "status" => "success",
      "message" => "Produk berhasil dihapus"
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
