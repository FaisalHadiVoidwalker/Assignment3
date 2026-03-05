<?php
class Database
{
  private $host = "localhost";
  private $port = "3306";
  private $db_name = "inventaris";
  private $username = "root";
  private $password = "";
  public $conn;

  public function connect()
  {
    $this->conn = null;

    try {
      $this->conn = new PDO(
        "mysql:host=" . $this->host . ";port=" . $this->port . ";dbname=" . $this->db_name . ";charset=utf8mb4",
        $this->username,
        $this->password
      );

      $this->conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
      $this->conn->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
      $this->conn->setAttribute(PDO::ATTR_EMULATE_PREPARES, false);
    } catch (PDOException $e) {
      error_log("Database connection failed: " . $e->getMessage());
    }

    return $this->conn;
  }
}
