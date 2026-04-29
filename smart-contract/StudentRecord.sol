// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

/**
 * @title StudentRecord
 * @dev A simple smart contract to manage student records on the Ethereum blockchain
 * @notice This contract allows users to add, update, retrieve, and delete student records
 */

contract StudentRecord {
    
    // ==================== DATA STRUCTURES ====================
    
    /**
     * @dev Struct to store student information
     * @param name: Name of the student
     * @param rollNumber: Unique roll number of the student
     * @param marks: Total marks obtained by the student
     * @param timestamp: Time when the record was created/updated
     */
    struct Student {
        string name;
        uint rollNumber;
        uint marks;
        uint timestamp;
    }
    
    
    // ==================== STATE VARIABLES ====================
    
    // Owner of the contract (typically the institution admin)
    address public owner;
    
    // Mapping to store student records using studentId as key
    mapping(uint => Student) public students;
    
    // Mapping to check if a student ID exists
    mapping(uint => bool) public studentExists;
    
    // Array to keep track of all student IDs
    uint[] public studentIds;
    
    // Counter for total number of students
    uint public totalStudents = 0;
    
    
    // ==================== EVENTS ====================
    
    /**
     * @dev Event emitted when a new student record is added
     * @param studentId: ID of the added student
     * @param name: Name of the student
     * @param rollNumber: Roll number of the student
     * @param marks: Marks of the student
     * @param timestamp: Time of addition
     */
    event StudentAdded(
        uint indexed studentId,
        string name,
        uint rollNumber,
        uint marks,
        uint timestamp
    );
    
    /**
     * @dev Event emitted when a student record is updated
     * @param studentId: ID of the updated student
     * @param name: Updated name
     * @param rollNumber: Updated roll number
     * @param marks: Updated marks
     * @param timestamp: Time of update
     */
    event StudentUpdated(
        uint indexed studentId,
        string name,
        uint rollNumber,
        uint marks,
        uint timestamp
    );
    
    /**
     * @dev Event emitted when a student record is deleted
     * @param studentId: ID of the deleted student
     * @param timestamp: Time of deletion
     */
    event StudentDeleted(
        uint indexed studentId,
        uint timestamp
    );
    
    
    // ==================== MODIFIERS ====================
    
    /**
     * @dev Modifier to check if caller is the contract owner
     */
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }
    
    /**
     * @dev Modifier to check if a student exists
     * @param _studentId: ID of the student to check
     */
    modifier studentMustExist(uint _studentId) {
        require(studentExists[_studentId], "Student does not exist");
        _;
    }
    
    /**
     * @dev Modifier to check if a student does not already exist
     * @param _studentId: ID of the student to check
     */
    modifier studentMustNotExist(uint _studentId) {
        require(!studentExists[_studentId], "Student already exists");
        _;
    }
    
    
    // ==================== CONSTRUCTOR ====================
    
    /**
     * @dev Constructor to set the contract owner
     */
    constructor() {
        owner = msg.sender;
    }
    
    
    // ==================== MAIN FUNCTIONS ====================
    
    /**
     * @dev Add a new student record
     * @param _studentId: Unique ID for the student
     * @param _name: Name of the student
     * @param _rollNumber: Roll number of the student
     * @param _marks: Total marks obtained by the student
     * 
     * Requirements:
     * - Only owner can add student
     * - Student ID must be unique
     * - Name must not be empty
     * - Marks must be between 0 and 100
     */
    function addStudent(
        uint _studentId,
        string memory _name,
        uint _rollNumber,
        uint _marks
    ) 
    public 
    onlyOwner 
    studentMustNotExist(_studentId) 
    {
        // Validate inputs
        require(bytes(_name).length > 0, "Student name cannot be empty");
        require(_marks <= 100, "Marks cannot exceed 100");
        require(_rollNumber > 0, "Roll number must be greater than 0");
        
        // Create student record
        students[_studentId] = Student({
            name: _name,
            rollNumber: _rollNumber,
            marks: _marks,
            timestamp: block.timestamp
        });
        
        // Mark student as existing
        studentExists[_studentId] = true;
        studentIds.push(_studentId);
        totalStudents++;
        
        // Emit event
        emit StudentAdded(
            _studentId,
            _name,
            _rollNumber,
            _marks,
            block.timestamp
        );
    }
    
    /**
     * @dev Retrieve a student record by ID
     * @param _studentId: ID of the student to retrieve
     * @return Student record containing name, roll number, marks, and timestamp
     * 
     * Requirements:
     * - Student must exist
     */
    function getStudent(uint _studentId) 
    public 
    view 
    studentMustExist(_studentId) 
    returns (Student memory) 
    {
        return students[_studentId];
    }
    
    /**
     * @dev Update an existing student record
     * @param _studentId: ID of the student to update
     * @param _name: Updated name of the student
     * @param _rollNumber: Updated roll number
     * @param _marks: Updated marks
     * 
     * Requirements:
     * - Only owner can update
     * - Student must exist
     * - Name must not be empty
     * - Marks must be between 0 and 100
     */
    function updateStudent(
        uint _studentId,
        string memory _name,
        uint _rollNumber,
        uint _marks
    ) 
    public 
    onlyOwner 
    studentMustExist(_studentId) 
    {
        // Validate inputs
        require(bytes(_name).length > 0, "Student name cannot be empty");
        require(_marks <= 100, "Marks cannot exceed 100");
        require(_rollNumber > 0, "Roll number must be greater than 0");
        
        // Update student record
        students[_studentId].name = _name;
        students[_studentId].rollNumber = _rollNumber;
        students[_studentId].marks = _marks;
        students[_studentId].timestamp = block.timestamp;
        
        // Emit event
        emit StudentUpdated(
            _studentId,
            _name,
            _rollNumber,
            _marks,
            block.timestamp
        );
    }
    
    /**
     * @dev Delete a student record
     * @param _studentId: ID of the student to delete
     * 
     * Requirements:
     * - Only owner can delete
     * - Student must exist
     */
    function deleteStudent(uint _studentId) 
    public 
    onlyOwner 
    studentMustExist(_studentId) 
    {
        // Delete student record
        delete students[_studentId];
        studentExists[_studentId] = false;
        totalStudents--;
        
        // Remove from studentIds array
        for (uint i = 0; i < studentIds.length; i++) {
            if (studentIds[i] == _studentId) {
                studentIds[i] = studentIds[studentIds.length - 1];
                studentIds.pop();
                break;
            }
        }
        
        // Emit event
        emit StudentDeleted(_studentId, block.timestamp);
    }
    
    /**
     * @dev Get total number of students stored in the contract
     * @return Total count of students
     */
    function getTotalStudents() public view returns (uint) {
        return totalStudents;
    }
    
    /**
     * @dev Get all student IDs
     * @return Array of all student IDs
     */
    function getAllStudentIds() public view returns (uint[] memory) {
        return studentIds;
    }
    
    /**
     * @dev Check if a student exists
     * @param _studentId: ID of the student to check
     * @return Boolean indicating if student exists
     */
    function isStudentExists(uint _studentId) public view returns (bool) {
        return studentExists[_studentId];
    }
    
    /**
     * @dev Transfer ownership to another address
     * @param _newOwner: Address of the new owner
     * 
     * Requirements:
     * - Only current owner can call this
     * - New owner address must not be zero
     */
    function transferOwnership(address _newOwner) 
    public 
    onlyOwner 
    {
        require(_newOwner != address(0), "New owner cannot be zero address");
        owner = _newOwner;
    }
}
