<?php
class Product
{
  private $conn;
  private $table = "products";

  public function __construct($db)
  {
    $this->conn = $db;
  }

  public function getAll()
  {
    $query = "SELECT p.*, c.nama_kategori 
                  FROM products p
                  LEFT JOIN categories c 
                  ON p.category_id = c.id";

    $stmt = $this->conn->prepare($query);
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
  }

  public function getById($id)
  {
    $query = "SELECT p.*, c.nama_kategori 
                  FROM products p
                  LEFT JOIN categories c 
                  ON p.category_id = c.id
                  WHERE p.id = ?";

    $stmt = $this->conn->prepare($query);
    $stmt->execute([$id]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
  }

  public function getByCategory($category_id)
  {
    $query = "SELECT * FROM " . $this->table . " WHERE category_id = ?";
    $stmt = $this->conn->prepare($query);
    $stmt->execute([$category_id]);
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
  }

  public function create($nama, $harga, $stok, $category_id)
  {

    if ($stok < 0) return false;

    $query = "INSERT INTO " . $this->table . "
                  (nama_barang, harga, stok, category_id)
                  VALUES (?, ?, ?, ?)";

    $stmt = $this->conn->prepare($query);
    return $stmt->execute([$nama, $harga, $stok, $category_id]);
  }

  public function update($id, $nama, $harga, $stok, $category_id)
  {

    if ($stok < 0) return false;

    $query = "UPDATE " . $this->table . "
                  SET nama_barang=?, harga=?, stok=?, category_id=?
                  WHERE id=?";

    $stmt = $this->conn->prepare($query);
    $stmt->execute([$nama, $harga, $stok, $category_id, $id]);
    return $stmt->rowCount() > 0;
  }

  public function delete($id)
  {
    $query = "DELETE FROM " . $this->table . " WHERE id=?";
    $stmt = $this->conn->prepare($query);
    $stmt->execute([$id]);
    return $stmt->rowCount() > 0;
  }
}
