<?php
class Category
{
  private $conn;
  private $table = "categories";

  public function __construct($db)
  {
    $this->conn = $db;
  }

  public function getAll()
  {
    $query = "SELECT * FROM " . $this->table;
    $stmt = $this->conn->prepare($query);
    $stmt->execute();
    return $stmt->fetchAll(PDO::FETCH_ASSOC);
  }

  public function getById($id)
  {
    $query = "SELECT * FROM " . $this->table . " WHERE id = ?";
    $stmt = $this->conn->prepare($query);
    $stmt->execute([$id]);
    return $stmt->fetch(PDO::FETCH_ASSOC);
  }

  public function create($nama_kategori)
  {
    $query = "INSERT INTO " . $this->table . " (nama_kategori) VALUES (?)";
    $stmt = $this->conn->prepare($query);
    return $stmt->execute([$nama_kategori]);
  }

  public function update($id, $nama_kategori)
  {
    $query = "UPDATE " . $this->table . " SET nama_kategori = ? WHERE id = ?";
    $stmt = $this->conn->prepare($query);
    $stmt->execute([$nama_kategori, $id]);
    return $stmt->rowCount() > 0;
  }

  public function delete($id)
  {
    $query = "DELETE FROM " . $this->table . " WHERE id = ?";
    $stmt = $this->conn->prepare($query);
    $stmt->execute([$id]);
    return $stmt->rowCount() > 0;
  }
}
