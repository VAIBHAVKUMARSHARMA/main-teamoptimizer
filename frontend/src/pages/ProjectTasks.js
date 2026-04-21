import React, { useState, useEffect } from 'react';
import {
  Box, Heading, VStack, HStack, Card, CardBody, CardHeader, Button, Text, Badge,
  Select, Input, SimpleGrid, useToast, IconButton, Modal, ModalOverlay, ModalContent,
  ModalHeader, ModalFooter, ModalBody, ModalCloseButton, useDisclosure, FormControl, FormLabel,
  Textarea
} from '@chakra-ui/react';
import { FiPlus, FiTrash2, FiClock, FiCheckCircle, FiCircle } from 'react-icons/fi';
import API_URL from '../config';

export default function ProjectTasks() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const toast = useToast();

  const [newTask, setNewTask] = useState({ title: '', description: '', status: 'todo' });

  useEffect(() => {
    fetchProjects();
  }, []);

  useEffect(() => {
    if (selectedProject) {
      fetchTasks(selectedProject);
    } else {
      setTasks([]);
    }
  }, [selectedProject]);

  const fetchProjects = async () => {
    try {
      const response = await fetch(`${API_URL}/projects/`);
      const data = await response.json();
      setProjects(data);
      if (data.length > 0) setSelectedProject(data[0].id || data[0]._id);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchTasks = async (projectId) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/projects/${projectId}/tasks`);
      setTasks(await response.json());
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  const handleCreateTask = async () => {
    if (!newTask.title) return;
    try {
      const res = await fetch(`${API_URL}/projects/${selectedProject}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newTask)
      });
      if (res.ok) {
        toast({ title: 'Task Created', status: 'success', duration: 2000 });
        setNewTask({ title: '', description: '', status: 'todo' });
        onClose();
        fetchTasks(selectedProject);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      await fetch(`${API_URL}/projects/tasks/${taskId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      fetchTasks(selectedProject);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteTask = async (taskId) => {
    try {
      await fetch(`${API_URL}/projects/tasks/${taskId}`, { method: 'DELETE' });
      fetchTasks(selectedProject);
    } catch (e) {
      console.error(e);
    }
  };

  const getStatusIcon = (status) => {
    if (status === 'todo') return <FiCircle />;
    if (status === 'in_progress') return <FiClock />;
    return <FiCheckCircle />;
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'gray' },
    { id: 'in_progress', title: 'In Progress', color: 'blue' },
    { id: 'done', title: 'Done', color: 'green' }
  ];

  return (
    <Box>
      <VStack spacing={6} align="stretch">
        <HStack justify="space-between">
          <Heading size="lg" color="pueblo.800">Project Tasks (Kanban)</Heading>
          <Select 
            w="300px" 
            value={selectedProject} 
            onChange={(e) => setSelectedProject(e.target.value)}
            bg="white"
          >
            {projects.map(p => (
              <option key={p.id || p._id} value={p.id || p._id}>{p.name}</option>
            ))}
          </Select>
        </HStack>

        <HStack justify="flex-end">
          <Button leftIcon={<FiPlus />} colorScheme="pueblo" onClick={onOpen} isDisabled={!selectedProject}>
            New Task
          </Button>
        </HStack>

        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
          {columns.map(col => (
            <Box key={col.id} bg="whiteAlpha.600" p={4} borderRadius="xl" shadow="sm" border="1px solid" borderColor="gray.100">
              <HStack justify="space-between" mb={4}>
                <Heading size="sm" color={`${col.color}.700`}>{col.title}</Heading>
                <Badge colorScheme={col.color}>{tasks.filter(t => t.status === col.id).length}</Badge>
              </HStack>
              <VStack spacing={3} align="stretch">
                {tasks.filter(t => t.status === col.id).map(task => (
                  <Card key={task.id} size="sm" shadow="sm" borderLeft="4px solid" borderLeftColor={`${col.color}.400`}>
                    <CardBody>
                      <HStack justify="space-between" align="start">
                        <VStack align="start" spacing={1}>
                          <Text fontWeight="semibold" fontSize="sm">{task.title}</Text>
                          {task.description && <Text fontSize="xs" color="gray.500" noOfLines={2}>{task.description}</Text>}
                        </VStack>
                        <IconButton 
                          icon={<FiTrash2 />} 
                          size="xs" 
                          variant="ghost" 
                          colorScheme="red" 
                          onClick={() => deleteTask(task.id)}
                        />
                      </HStack>
                      <HStack mt={3} justify="space-between">
                        <Badge size="sm" colorScheme={col.color} display="flex" alignItems="center" gap={1}>
                          {getStatusIcon(task.status)}
                          {col.title}
                        </Badge>
                        <Select 
                          size="xs" w="auto" 
                          value={task.status} 
                          onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                        >
                          <option value="todo">To Do</option>
                          <option value="in_progress">In Progress</option>
                          <option value="done">Done</option>
                        </Select>
                      </HStack>
                    </CardBody>
                  </Card>
                ))}
              </VStack>
            </Box>
          ))}
        </SimpleGrid>
      </VStack>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Add New Task</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel>Task Title</FormLabel>
                <Input value={newTask.title} onChange={e => setNewTask({...newTask, title: e.target.value})} />
              </FormControl>
              <FormControl>
                <FormLabel>Description</FormLabel>
                <Textarea value={newTask.description} onChange={e => setNewTask({...newTask, description: e.target.value})} />
              </FormControl>
              <FormControl>
                <FormLabel>Status</FormLabel>
                <Select value={newTask.status} onChange={e => setNewTask({...newTask, status: e.target.value})}>
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </Select>
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onClose}>Cancel</Button>
            <Button colorScheme="pueblo" onClick={handleCreateTask}>Save</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </Box>
  );
}
